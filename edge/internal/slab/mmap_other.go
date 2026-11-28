//go:build !unix

package slab

import (
	"fmt"
	"os"
)

// MappedFile provides a portable byte-slice fallback on non-Unix platforms.
type MappedFile struct {
	Data []byte
}

// MapFile reads path into memory on non-Unix development hosts.
func MapFile(path string) (*MappedFile, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", path, err)
	}
	return &MappedFile{Data: data}, nil
}

// Close releases the fallback slice reference.
func (m *MappedFile) Close() error {
	if m != nil {
		m.Data = nil
	}
	return nil
}
