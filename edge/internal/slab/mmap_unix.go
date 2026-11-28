//go:build unix

package slab

import (
	"fmt"
	"os"
	"syscall"
)

// MappedFile holds a read-only POSIX memory-mapped byte slice backed by the OS page cache.
type MappedFile struct {
	Data   []byte
	mapped bool
}

// MapFile maps path into virtual memory using PROT_READ and MAP_SHARED.
// Empty files return an empty non-mapped slice safely without invoking mmap.
func MapFile(path string) (*MappedFile, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("open %s: %w", path, err)
	}
	defer f.Close()

	info, err := f.Stat()
	if err != nil {
		return nil, fmt.Errorf("stat %s: %w", path, err)
	}

	size := int(info.Size())
	if size == 0 {
		return &MappedFile{Data: []byte{}, mapped: false}, nil
	}

	data, err := syscall.Mmap(int(f.Fd()), 0, size, syscall.PROT_READ, syscall.MAP_SHARED)
	if err != nil {
		return nil, fmt.Errorf("mmap %s: %w", path, err)
	}

	return &MappedFile{Data: data, mapped: true}, nil
}

// Close releases the underlying virtual memory mapping via syscall.Munmap.
func (m *MappedFile) Close() error {
	if m == nil || !m.mapped || len(m.Data) == 0 {
		return nil
	}
	err := syscall.Munmap(m.Data)
	m.Data = nil
	m.mapped = false
	return err
}
