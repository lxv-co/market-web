import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type ValidationErrors,
  type ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InquiryStatusLookup, LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function trimmedMinLengthValidator(minLen: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = typeof control.value === 'string' ? control.value : '';
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return { required: true };
    }
    if (trimmed.length < minLen) {
      return { minlength: { requiredLength: minLen, actualLength: trimmed.length } };
    }
    return null;
  };
}

@Component({
  selector: 'app-lead-capture',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, TablerIcon, RouterLink],
  template: `
    <section
      id="agent-studio"
      aria-labelledby="contact-studio-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-12 relative z-10">
        <!-- Section Header -->
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#3EB991]">
            {{ localeStore.bundle().contact.eyebrow }}
          </p>
          <h2
            id="contact-studio-heading"
            class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
          >
            {{ localeStore.bundle().contact.heading }}
          </h2>
          <p class="text-[#8C94A8] text-base font-light leading-relaxed">
            {{ localeStore.bundle().contact.subheading }}
          </p>
        </div>

        <!-- 12-Column Split -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left: Elevated Roman Glass Lead Capture Form -->
          <div class="lg:col-span-6 roman-glass-elevated rounded-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
            <div
              class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#3EB991]/70 to-transparent"
              aria-hidden="true"
            ></div>

            <!-- Step Indicator Bar -->
            <div class="grid grid-cols-3 gap-2" role="tablist" aria-label="Consultation form steps">
              @for (stepTitle of localeStore.bundle().contact.stepLabels; track stepTitle; let idx = $index) {
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="currentStep() === idx + 1"
                  (click)="goToStep(idx + 1)"
                  class="py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors text-left flex items-center justify-between gap-1.5 cursor-pointer"
                  [class.bg-[#3EB991]/15]="currentStep() === idx + 1"
                  [class.border-[#3EB991]]="currentStep() === idx + 1"
                  [class.text-[#3EB991]]="currentStep() === idx + 1"
                  [class.border-white/10]="currentStep() !== idx + 1"
                  [class.bg-[#0D0E12]/40]="currentStep() !== idx + 1"
                  [class.text-[#8C94A8]]="currentStep() !== idx + 1"
                  [class.hover:text-[#F5FFFA]]="currentStep() !== idx + 1"
                >
                  <span class="truncate">{{ stepTitle }}</span>
                  @if (isStepComplete(idx + 1)) {
                    <app-tabler-icon name="check" [size]="14" iconClass="text-[#3EB991] shrink-0" />
                  }
                </button>
              }
            </div>

            @if (botService.selectedTrack(); as selectedScope) {
              <div class="rounded-xl border border-[#3EB991]/35 bg-[#3EB991]/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                <div class="text-[#F5FFFA] truncate">
                  <span class="text-[#3EB991] font-medium">{{ localeStore.bundle().contact.selectedTrackLabel }}</span>
                  <span class="ml-1.5">{{ selectedScope }}</span>
                </div>
                <button
                  type="button"
                  (click)="goToStep(2)"
                  class="text-[#20B2AA] hover:underline shrink-0 cursor-pointer"
                >
                  {{ localeStore.bundle().contact.scopeLinkLabel }}
                </button>
              </div>
            }

            @if (botService.executionStatus() === 'error' && botService.errorMessage()) {
              <div
                role="alert"
                class="rounded-xl border border-[#ffb4ab]/40 bg-[#93000a]/25 p-4 flex items-start gap-3"
              >
                <app-tabler-icon name="alert-triangle" [size]="18" iconClass="text-[#ffb4ab] mt-0.5 shrink-0" />
                <div class="space-y-1">
                  <div class="text-sm font-medium text-[#ffdad6]">{{ localeStore.bundle().contact.submitErrorTitle }}</div>
                  <p class="text-xs text-[#ffdad6]/85">
                    {{ botService.errorMessage() }} {{ localeStore.bundle().contact.submitErrorSuffix }} {{ localeStore.bundle().organization.email }}.
                  </p>
                </div>
              </div>
            }

            <!-- Multi-Step Reactive Form -->
            <form [formGroup]="leadForm" (ngSubmit)="onSubmit()" novalidate class="space-y-5">
              <!-- Honeypot Field (hidden from assistive tech & human visitors) -->
              <div class="sr-only" aria-hidden="true">
                <label for="leadWebsiteHp">Website</label>
                <input
                  id="leadWebsiteHp"
                  type="text"
                  tabindex="-1"
                  autocomplete="off"
                  [value]="honeypotWebsite()"
                  (input)="updateHoneypot($event)"
                />
              </div>

              @if (currentStep() === 1) {
                <div class="space-y-5">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <!-- Full Name -->
                    <div class="space-y-1.5">
                      <label for="leadName" class="flex items-center justify-between text-xs text-[#CFD2DC] font-medium">
                        <span>
                          {{ localeStore.bundle().contact.nameLabel }}
                          <span class="text-[#3EB991] ml-0.5" aria-hidden="true">*</span>
                        </span>
                      </label>
                      <div class="relative">
                        <span class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#8C94A8]">
                          <app-tabler-icon name="user" [size]="15" />
                        </span>
                        <input
                          id="leadName"
                          type="text"
                          autocomplete="name"
                          formControlName="name"
                          maxlength="120"
                          [attr.aria-invalid]="isFieldInvalid('name')"
                          [attr.aria-describedby]="isFieldInvalid('name') ? 'leadNameError' : null"
                          placeholder="Elena Vance"
                          class="w-full bg-[#0D0E12]/85 border rounded-xl pl-10 pr-9 py-2.5 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:ring-2 focus:ring-[#3EB991]/20 transition-colors"
                          [class.border-[#ffb4ab]]="isFieldInvalid('name')"
                          [class.border-[#3EB991]/70]="isFieldValid('name')"
                          [class.border-[#8C94A8]/30]="!isFieldInvalid('name') && !isFieldValid('name')"
                          [class.focus:border-[#3EB991]]="!isFieldInvalid('name')"
                        />
                        @if (isFieldValid('name')) {
                          <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#3EB991]">
                            <app-tabler-icon name="check" [size]="15" />
                          </span>
                        }
                      </div>
                      @if (getNameError(); as errMsg) {
                        <p id="leadNameError" role="alert" class="text-xs text-[#ffb4ab] flex items-center gap-1.5">
                          <app-tabler-icon name="alert-triangle" [size]="13" iconClass="shrink-0" />
                          <span>{{ errMsg }}</span>
                        </p>
                      }
                    </div>

                    <!-- Work Email -->
                    <div class="space-y-1.5">
                      <label for="leadEmail" class="flex items-center justify-between text-xs text-[#CFD2DC] font-medium">
                        <span>
                          {{ localeStore.bundle().contact.emailLabel }}
                          <span class="text-[#3EB991] ml-0.5" aria-hidden="true">*</span>
                        </span>
                      </label>
                      <div class="relative">
                        <span class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#8C94A8]">
                          <app-tabler-icon name="mail" [size]="15" />
                        </span>
                        <input
                          id="leadEmail"
                          type="email"
                          autocomplete="email"
                          formControlName="email"
                          maxlength="160"
                          [attr.aria-invalid]="isFieldInvalid('email')"
                          [attr.aria-describedby]="isFieldInvalid('email') ? 'leadEmailError' : null"
                          placeholder="elena&#64;company.ca"
                          class="w-full bg-[#0D0E12]/85 border rounded-xl pl-10 pr-9 py-2.5 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:ring-2 focus:ring-[#3EB991]/20 transition-colors"
                          [class.border-[#ffb4ab]]="isFieldInvalid('email')"
                          [class.border-[#3EB991]/70]="isFieldValid('email')"
                          [class.border-[#8C94A8]/30]="!isFieldInvalid('email') && !isFieldValid('email')"
                          [class.focus:border-[#3EB991]]="!isFieldInvalid('email')"
                        />
                        @if (isFieldValid('email')) {
                          <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#3EB991]">
                            <app-tabler-icon name="check" [size]="15" />
                          </span>
                        }
                      </div>
                      @if (getEmailError(); as errMsg) {
                        <p id="leadEmailError" role="alert" class="text-xs text-[#ffb4ab] flex items-center gap-1.5">
                          <app-tabler-icon name="alert-triangle" [size]="13" iconClass="shrink-0" />
                          <span>{{ errMsg }}</span>
                        </p>
                      }
                    </div>
                  </div>

                  <!-- Company & Optional Role -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div class="space-y-1.5">
                      <label for="leadCompany" class="flex items-center justify-between text-xs text-[#CFD2DC] font-medium">
                        <span>
                          {{ localeStore.bundle().contact.companyLabel }}
                          <span class="text-[#3EB991] ml-0.5" aria-hidden="true">*</span>
                        </span>
                      </label>
                      <div class="relative">
                        <span class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#8C94A8]">
                          <app-tabler-icon name="building" [size]="15" />
                        </span>
                        <input
                          id="leadCompany"
                          type="text"
                          autocomplete="organization"
                          formControlName="company"
                          maxlength="140"
                          [attr.aria-invalid]="isFieldInvalid('company')"
                          [attr.aria-describedby]="isFieldInvalid('company') ? 'leadCompanyError' : null"
                          placeholder="Alberta Infrastructure Partners"
                          class="w-full bg-[#0D0E12]/85 border rounded-xl pl-10 pr-9 py-2.5 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:ring-2 focus:ring-[#3EB991]/20 transition-colors"
                          [class.border-[#ffb4ab]]="isFieldInvalid('company')"
                          [class.border-[#3EB991]/70]="isFieldValid('company')"
                          [class.border-[#8C94A8]/30]="!isFieldInvalid('company') && !isFieldValid('company')"
                          [class.focus:border-[#3EB991]]="!isFieldInvalid('company')"
                        />
                        @if (isFieldValid('company')) {
                          <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#3EB991]">
                            <app-tabler-icon name="check" [size]="15" />
                          </span>
                        }
                      </div>
                      @if (getCompanyError(); as errMsg) {
                        <p id="leadCompanyError" role="alert" class="text-xs text-[#ffb4ab] flex items-center gap-1.5">
                          <app-tabler-icon name="alert-triangle" [size]="13" iconClass="shrink-0" />
                          <span>{{ errMsg }}</span>
                        </p>
                      }
                    </div>

                    <div class="space-y-1.5">
                      <label for="leadRole" class="flex items-center justify-between text-xs text-[#CFD2DC] font-medium">
                        <span>{{ localeStore.bundle().contact.roleLabel }}</span>
                        <span class="text-[11px] text-[#8C94A8] font-normal">{{ localeStore.bundle().contact.optionalLabel }}</span>
                      </label>
                      <input
                        id="leadRole"
                        type="text"
                        autocomplete="organization-title"
                        formControlName="roleTitle"
                        maxlength="100"
                        placeholder="VP Infrastructure & Operations"
                        class="w-full bg-[#0D0E12]/85 border border-[#8C94A8]/30 rounded-xl px-3.5 py-2.5 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:border-[#3EB991] focus:ring-2 focus:ring-[#3EB991]/20 transition-colors"
                      />
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-4 pt-2 border-t border-white/10">
                    <span class="text-xs text-[#8C94A8]">
                      {{ localeStore.bundle().contact.requiredHint }} <span class="text-[#3EB991]">*</span>
                    </span>
                    <button
                      type="button"
                      (click)="advanceFromStep1()"
                      class="py-2.5 px-5 rounded-xl bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors glow-patina inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{{ localeStore.bundle().contact.nextStepLabel }}</span>
                      <app-tabler-icon name="arrow-right" [size]="15" />
                    </button>
                  </div>
                </div>
              }

              @if (currentStep() === 2) {
                <div class="space-y-5">
                  <div class="space-y-1.5">
                    <label for="leadScope" class="block text-xs text-[#CFD2DC] font-medium">
                      {{ localeStore.bundle().contact.scopeLabel }}
                    </label>
                    <select
                      id="leadScope"
                      formControlName="serviceScope"
                      class="w-full bg-[#0D0E12]/85 border border-[#8C94A8]/30 rounded-xl px-3.5 py-2.5 text-sm text-[#F5FFFA] focus:outline-none focus:border-[#3EB991] focus:ring-2 focus:ring-[#3EB991]/20 transition-colors cursor-pointer"
                    >
                      @for (scope of localeStore.bundle().contact.serviceScopes; track scope) {
                        <option [value]="scope">{{ scope }}</option>
                      }
                    </select>
                  </div>

                  <div class="space-y-2">
                    <span class="block text-xs text-[#CFD2DC] font-medium">
                      {{ localeStore.bundle().contact.budgetLabel }}
                    </span>
                    <div class="grid grid-cols-2 gap-2.5">
                      @for (tier of localeStore.bundle().contact.budgetTiers; track tier) {
                        <button
                          type="button"
                          (click)="selectBudgetTier(tier)"
                          class="py-2.5 px-3.5 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                          [class.bg-[#20B2AA]/15]="leadForm.controls.budget.value === tier"
                          [class.border-[#20B2AA]]="leadForm.controls.budget.value === tier"
                          [class.text-[#F5FFFA]]="leadForm.controls.budget.value === tier"
                          [class.border-white/10]="leadForm.controls.budget.value !== tier"
                          [class.bg-[#0D0E12]/50]="leadForm.controls.budget.value !== tier"
                          [class.text-[#8C94A8]]="leadForm.controls.budget.value !== tier"
                          [class.hover:text-[#F5FFFA]]="leadForm.controls.budget.value !== tier"
                        >
                          <span>{{ tier }}</span>
                          @if (leadForm.controls.budget.value === tier) {
                            <app-tabler-icon name="check" [size]="14" iconClass="text-[#20B2AA] shrink-0" />
                          }
                        </button>
                      }
                    </div>
                  </div>

                  <div class="space-y-2">
                    <span class="block text-xs text-[#CFD2DC] font-medium">
                      {{ localeStore.bundle().contact.targetTimelineLabel }}
                    </span>
                    <div class="grid grid-cols-2 gap-2.5">
                      @for (horizon of localeStore.bundle().contact.timelineOptions; track horizon) {
                        <button
                          type="button"
                          (click)="selectedTimeline.set(horizon)"
                          class="py-2.5 px-3.5 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                          [class.bg-[#3EB991]/15]="activeTimeline() === horizon"
                          [class.border-[#3EB991]]="activeTimeline() === horizon"
                          [class.text-[#F5FFFA]]="activeTimeline() === horizon"
                          [class.border-white/10]="activeTimeline() !== horizon"
                          [class.bg-[#0D0E12]/50]="activeTimeline() !== horizon"
                          [class.text-[#8C94A8]]="activeTimeline() !== horizon"
                          [class.hover:text-[#F5FFFA]]="activeTimeline() !== horizon"
                        >
                          <span>{{ horizon }}</span>
                          @if (activeTimeline() === horizon) {
                            <app-tabler-icon name="check" [size]="14" iconClass="text-[#3EB991] shrink-0" />
                          }
                        </button>
                      }
                    </div>
                  </div>

                  <label class="flex items-start gap-3 p-3.5 rounded-xl bg-[#0D0E12]/70 border border-white/10 cursor-pointer hover:border-white/20 transition-colors">
                    <input
                      type="checkbox"
                      [checked]="needsNda()"
                      (change)="toggleNda($event)"
                      class="mt-0.5 h-4 w-4 accent-[#3EB991] cursor-pointer shrink-0 rounded"
                    />
                    <span class="text-xs text-[#CFD2DC] leading-relaxed">
                      {{ localeStore.bundle().contact.ndaRequestLabel }}
                    </span>
                  </label>

                  <div class="flex items-center justify-between pt-2 border-t border-white/10">
                    <button
                      type="button"
                      (click)="currentStep.set(1)"
                      class="py-2.5 px-4 rounded-xl border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors cursor-pointer"
                    >
                      {{ localeStore.bundle().contact.prevStepLabel }}
                    </button>
                    <button
                      type="button"
                      (click)="currentStep.set(3)"
                      class="py-2.5 px-5 rounded-xl bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors glow-patina inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{{ localeStore.bundle().contact.nextStepLabel }}</span>
                      <app-tabler-icon name="arrow-right" [size]="15" />
                    </button>
                  </div>
                </div>
              }

              @if (currentStep() === 3) {
                <div class="space-y-4">
                  <!-- Compact Request Summary Bar -->
                  <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-3.5 flex items-start justify-between gap-3">
                    <div class="space-y-1 text-xs">
                      <div class="text-[#F5FFFA] font-medium">
                        {{ leadForm.controls.name.value }} · {{ leadForm.controls.company.value }}
                      </div>
                      <div class="text-[#8C94A8]">
                        {{ leadForm.controls.serviceScope.value }} · {{ leadForm.controls.budget.value }} · {{ activeTimeline() }}
                        @if (needsNda()) {
                          <span> · {{ localeStore.bundle().contact.receiptLabels.nda }}</span>
                        }
                      </div>
                    </div>
                    <button
                      type="button"
                      (click)="currentStep.set(2)"
                      class="text-xs text-[#20B2AA] hover:underline shrink-0 cursor-pointer"
                    >
                      {{ localeStore.bundle().contact.editLabel }}
                    </button>
                  </div>

                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <label for="leadMessage" class="block text-xs text-[#CFD2DC] font-medium">
                        {{ localeStore.bundle().contact.messageLabel }} <span class="text-[#3EB991]" aria-hidden="true">*</span>
                      </label>
                      <span class="text-[11px] font-mono text-[#8C94A8] tabular-nums">
                        {{ leadForm.controls.message.value.length }} / 2000
                      </span>
                    </div>
                    <textarea
                      id="leadMessage"
                      formControlName="message"
                      maxlength="2000"
                      rows="4"
                      [attr.aria-invalid]="isFieldInvalid('message')"
                      [placeholder]="localeStore.bundle().contact.messagePlaceholder"
                      class="w-full bg-[#0D0E12]/85 border rounded-xl px-3.5 py-2.5 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:ring-2 focus:ring-[#3EB991]/20 resize-none transition-colors"
                      [class.border-[#ffb4ab]]="isFieldInvalid('message')"
                      [class.border-[#8C94A8]/30]="!isFieldInvalid('message')"
                      [class.focus:border-[#3EB991]]="!isFieldInvalid('message')"
                    ></textarea>
                    @if (isFieldInvalid('message')) {
                      <p role="alert" class="text-xs text-[#ffb4ab] flex items-center gap-1.5">
                        <app-tabler-icon name="alert-triangle" [size]="13" iconClass="shrink-0" />
                        <span>{{ localeStore.bundle().contact.messageError }}</span>
                      </p>
                    }
                  </div>

                  <label class="flex items-start gap-3 p-3.5 rounded-xl bg-[#0D0E12]/70 border border-white/10 cursor-pointer hover:border-white/20 transition-colors">
                    <input
                      type="checkbox"
                      formControlName="consentAccepted"
                      class="mt-0.5 h-4 w-4 accent-[#3EB991] cursor-pointer shrink-0 rounded"
                    />
                    <span class="text-xs text-[#CFD2DC] leading-relaxed">
                      {{ localeStore.bundle().contact.consentLabel }}
                      <a routerLink="/legal/privacy" class="text-[#20B2AA] hover:underline ml-1">
                        {{ localeStore.bundle().legal.privacy.title }}
                      </a>
                      ·
                      <a routerLink="/legal/terms" class="text-[#20B2AA] hover:underline">
                        {{ localeStore.bundle().contact.termsLabel }}
                      </a>
                    </span>
                  </label>
                  @if (leadForm.controls.consentAccepted.touched && leadForm.controls.consentAccepted.invalid) {
                    <p role="alert" class="text-xs text-[#ffb4ab]">
                      {{ localeStore.bundle().contact.consentError }}
                    </p>
                  }

                  <label class="flex items-start gap-3 p-3 rounded-xl bg-[#0D0E12]/45 border border-white/5 cursor-pointer hover:border-white/15 transition-colors">
                    <input
                      type="checkbox"
                      [checked]="marketingOptIn()"
                      (change)="toggleMarketingOptIn($event)"
                      class="mt-0.5 h-4 w-4 accent-[#20B2AA] cursor-pointer shrink-0 rounded"
                    />
                    <span class="text-[11px] text-[#8C94A8] leading-relaxed">
                      {{ localeStore.bundle().contact.caslOptInLabel }}
                    </span>
                  </label>

                  <div class="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      (click)="currentStep.set(2)"
                      class="py-2.5 px-4 rounded-xl border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors cursor-pointer"
                    >
                      {{ localeStore.bundle().contact.prevStepLabel }}
                    </button>

                    <button
                      type="submit"
                      [disabled]="leadForm.invalid || botService.isProcessing()"
                      class="flex-1 py-3 px-6 rounded-xl bg-[#3EB991] hover:bg-[#34a37f] disabled:opacity-50 disabled:cursor-not-allowed text-[#0D0E12] text-xs font-semibold transition-colors glow-patina inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      @if (botService.executionStatus() === 'loading') {
                        <app-tabler-icon name="loader-2" [size]="16" iconClass="animate-spin" />
                        <span>{{ localeStore.bundle().contact.submittingLabel }}</span>
                      } @else {
                        <app-tabler-icon name="send" [size]="16" />
                        <span>{{ localeStore.bundle().contact.submitLabel }}</span>
                      }
                    </button>
                  </div>
                </div>
              }
            </form>
          </div>

          <!-- Right: Elevated Public-Facing Confirmation & Status Tracker -->
          <div
            class="lg:col-span-6 roman-glass-elevated rounded-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden"
            aria-live="polite"
          >
            <div
              class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#20B2AA]/60 to-transparent"
              aria-hidden="true"
            ></div>

            @if (latestConfirmation(); as confirmation) {
              <div class="space-y-6">
                <div class="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div class="flex items-start gap-3">
                    <div class="w-10 h-10 rounded-xl bg-[#3EB991]/15 border border-[#3EB991]/40 flex items-center justify-center text-[#3EB991] shrink-0">
                      <app-tabler-icon name="check" [size]="20" />
                    </div>
                    <div class="space-y-1">
                      <h3 class="font-heading text-lg font-semibold text-[#F5FFFA]">
                        {{ localeStore.bundle().contact.receiptTitle }}
                      </h3>
                      @if (confirmation.receiptId) {
                        <div class="flex items-center gap-2 flex-wrap">
                          <p class="text-xs font-mono text-[#3EB991] tabular-nums">
                            Reference ID: {{ confirmation.receiptId }}
                          </p>
                          <button
                            type="button"
                            (click)="copyReferenceId(confirmation.receiptId)"
                            class="px-2 py-0.5 rounded-lg border border-white/15 text-[11px] text-[#CFD2DC] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            {{ copiedReceiptId() ? localeStore.bundle().contact.copiedLabel : localeStore.bundle().contact.copyIdLabel }}
                          </button>
                        </div>
                      }
                    </div>
                  </div>
                </div>

                <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                  {{ confirmation.aiResponse }}
                </p>

                <!-- Submitted Details Summary Grid -->
                <div class="grid grid-cols-2 gap-3 text-xs">
                  <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-3 space-y-1">
                    <div class="text-[#8C94A8]">{{ localeStore.bundle().contact.receiptLabels.scope }}</div>
                    <div class="text-[#F5FFFA] font-medium truncate">
                      {{ confirmation.serviceScope || localeStore.bundle().contact.serviceScopes[0] }}
                    </div>
                  </div>
                  <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-3 space-y-1">
                    <div class="text-[#8C94A8]">{{ localeStore.bundle().contact.receiptLabels.budget }}</div>
                    <div class="text-[#F5FFFA] font-medium">
                      {{ confirmation.budget || localeStore.bundle().contact.budgetTiers[0] }}
                    </div>
                  </div>
                  <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-3 space-y-1">
                    <div class="text-[#8C94A8]">{{ localeStore.bundle().contact.receiptLabels.timeline }}</div>
                    <div class="text-[#F5FFFA] font-medium">
                      {{ confirmation.timeline || activeTimeline() }}
                    </div>
                  </div>
                  <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-3 space-y-1">
                    <div class="text-[#8C94A8]">{{ localeStore.bundle().contact.receiptLabels.nda }}</div>
                    <div class="text-[#F5FFFA] font-medium">
                      {{ confirmation.needsNda ? localeStore.bundle().contact.receiptLabels.ndaRequested : localeStore.bundle().contact.receiptLabels.standardReview }}
                    </div>
                  </div>
                </div>

                <div class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-4 space-y-2 text-xs text-[#8C94A8]">
                  <div class="font-medium text-[#F5FFFA]">{{ localeStore.bundle().contact.receiptLabels.nextStepsTitle }}</div>
                  <p class="leading-relaxed">
                    {{ localeStore.bundle().contact.receiptLabels.nextStepsBody }}
                  </p>
                </div>

                <button
                  type="button"
                  (click)="startAnotherInquiry()"
                  class="py-2.5 px-4 rounded-xl border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <app-tabler-icon name="refresh" [size]="14" />
                  <span>{{ localeStore.bundle().contact.receiptLabels.submitAnother }}</span>
                </button>
              </div>
            } @else {
              <div class="space-y-6">
                <div class="space-y-1.5 border-b border-white/10 pb-5">
                  <h3 class="font-heading text-lg font-semibold text-[#F5FFFA]">
                    {{ localeStore.bundle().contact.diligenceGuide.heading }}
                  </h3>
                  <p class="text-xs text-[#8C94A8] leading-relaxed">
                    {{ localeStore.bundle().contact.diligenceGuide.subheading }}
                  </p>
                </div>

                <ol class="space-y-5">
                  @for (step of localeStore.bundle().contact.diligenceGuide.steps; track step.title; let idx = $index) {
                    <li class="flex items-start gap-3.5">
                      <span
                        class="w-7 h-7 rounded-lg text-xs font-mono font-semibold flex items-center justify-center shrink-0"
                        [class.bg-[#3EB991]/15]="idx === 0"
                        [class.border]="true"
                        [class.border-[#3EB991]/35]="idx === 0"
                        [class.text-[#3EB991]]="idx === 0"
                        [class.bg-[#20B2AA]/15]="idx === 1"
                        [class.border-[#20B2AA]/35]="idx === 1"
                        [class.text-[#20B2AA]]="idx === 1"
                        [class.bg-[#6A0DAD]/25]="idx >= 2"
                        [class.border-[#dfb7ff]/35]="idx >= 2"
                        [class.text-[#dfb7ff]]="idx >= 2"
                      >
                        0{{ idx + 1 }}
                      </span>
                      <div class="space-y-1">
                        <div class="text-sm font-medium text-[#F5FFFA]">{{ step.title }}</div>
                        <p class="text-xs text-[#8C94A8] leading-relaxed">
                          {{ step.body }}
                        </p>
                      </div>
                    </li>
                  }
                </ol>

                <!-- Toggleable Public Consultation Status Lookup -->
                <div class="pt-5 border-t border-white/10 space-y-4">
                  <button
                    type="button"
                    (click)="toggleStatusLookup()"
                    class="w-full flex items-center justify-between text-xs font-medium text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors cursor-pointer"
                  >
                    <span class="inline-flex items-center gap-2">
                      <app-tabler-icon name="file-text" [size]="15" iconClass="text-[#20B2AA]" />
                      <span>{{ localeStore.bundle().contact.diligenceGuide.lookupToggle }}</span>
                    </span>
                    <app-tabler-icon
                      name="chevron-down"
                      [size]="15"
                      [iconClass]="statusLookupOpen() ? 'rotate-180 transition-transform' : 'transition-transform'"
                    />
                  </button>

                  @if (statusLookupOpen()) {
                    <form
                      [formGroup]="lookupForm"
                      (ngSubmit)="onLookupSubmit()"
                      novalidate
                      class="rounded-xl bg-[#0D0E12]/75 border border-white/10 p-4 space-y-3"
                    >
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          formControlName="id"
                          [placeholder]="localeStore.bundle().contact.diligenceGuide.lookupIdPlaceholder"
                          [attr.aria-label]="localeStore.bundle().contact.diligenceGuide.lookupIdPlaceholder"
                          class="w-full bg-[#12141A] border border-[#8C94A8]/30 rounded-lg px-3 py-2 text-xs text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:border-[#3EB991]"
                        />
                        <input
                          type="email"
                          formControlName="email"
                          [placeholder]="localeStore.bundle().contact.diligenceGuide.lookupEmailPlaceholder"
                          [attr.aria-label]="localeStore.bundle().contact.diligenceGuide.lookupEmailPlaceholder"
                          class="w-full bg-[#12141A] border border-[#8C94A8]/30 rounded-lg px-3 py-2 text-xs text-[#F5FFFA] placeholder:text-[#8C94A8]/45 focus:outline-none focus:border-[#3EB991]"
                        />
                      </div>

                      <div class="flex items-center justify-between gap-3">
                        <button
                          type="submit"
                          [disabled]="lookupForm.invalid || lookupLoading()"
                          class="py-2 px-4 rounded-lg bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-medium text-[#F5FFFA] transition-colors cursor-pointer"
                        >
                          {{ lookupLoading() ? localeStore.bundle().contact.diligenceGuide.lookupChecking : localeStore.bundle().contact.diligenceGuide.lookupCheckBtn }}
                        </button>
                        @if (lookupError()) {
                          <span class="text-xs text-[#ffb4ab]">{{ lookupError() }}</span>
                        }
                      </div>

                      @if (lookupResult(); as found) {
                        <div class="pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span class="text-[#8C94A8]">{{ localeStore.bundle().contact.diligenceGuide.lookupStatusLabel }}</span>
                            <span class="ml-1.5 font-medium text-[#3EB991] uppercase">{{ found.status }}</span>
                          </div>
                          <div>
                            <span class="text-[#8C94A8]">{{ localeStore.bundle().contact.diligenceGuide.lookupTimelineLabel }}</span>
                            <span class="ml-1.5 text-[#F5FFFA]">{{ found.timeline }}</span>
                          </div>
                          <div class="col-span-2 truncate">
                            <span class="text-[#8C94A8]">{{ localeStore.bundle().contact.diligenceGuide.lookupScopeLabel }}</span>
                            <span class="ml-1.5 text-[#F5FFFA]">{{ found.serviceScope }}</span>
                          </div>
                        </div>
                      }
                    </form>
                  }
                </div>

                <div class="pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div class="flex items-center gap-2.5 text-[#CFD2DC]">
                    <app-tabler-icon name="mail" [size]="15" iconClass="text-[#3EB991]" />
                    <a
                      [href]="'mailto:' + localeStore.bundle().organization.email"
                      class="hover:text-[#F5FFFA] transition-colors truncate"
                    >
                      {{ localeStore.bundle().organization.email }}
                    </a>
                  </div>
                  <div class="flex items-center gap-2.5 text-[#8C94A8]">
                    <app-tabler-icon name="building" [size]="15" iconClass="text-[#20B2AA]" />
                    <span class="truncate">
                      {{ localeStore.bundle().organization.city }} · {{ localeStore.bundle().organization.openingHours }}
                    </span>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LeadCapture {
  readonly botService = inject(LeadBotService);
  readonly localeStore = inject(LocaleStore);

  readonly currentStep = signal<1 | 2 | 3>(1);
  readonly selectedTimeline = signal<string>('');
  readonly activeTimeline = computed(
    () =>
      this.selectedTimeline() ||
      this.localeStore.bundle().contact.timelineOptions[1] ||
      '1–3 Months',
  );
  readonly needsNda = signal<boolean>(false);
  readonly marketingOptIn = signal<boolean>(false);
  readonly honeypotWebsite = signal<string>('');
  readonly copiedReceiptId = signal<boolean>(false);

  readonly statusLookupOpen = signal<boolean>(false);
  readonly lookupLoading = signal<boolean>(false);
  readonly lookupResult = signal<InquiryStatusLookup | null>(null);
  readonly lookupError = signal<string | null>(null);

  readonly latestConfirmation = computed(() => this.botService.analyses()[0] ?? null);

  readonly leadForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [trimmedMinLengthValidator(2), Validators.maxLength(120)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(160),
        Validators.pattern(EMAIL_PATTERN),
      ],
    }),
    company: new FormControl('', {
      nonNullable: true,
      validators: [trimmedMinLengthValidator(2), Validators.maxLength(140)],
    }),
    roleTitle: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(100)],
    }),
    serviceScope: new FormControl(
      'Sovereign AI Compute & Data Residency',
      { nonNullable: true },
    ),
    budget: new FormControl('Pilot / Feasibility Briefing', { nonNullable: true }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [trimmedMinLengthValidator(1), Validators.maxLength(2000)],
    }),
    consentAccepted: new FormControl(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue],
    }),
  });

  constructor() {
    effect(() => {
      const track = this.botService.selectedTrack();
      if (track) {
        this.leadForm.controls.serviceScope.setValue(track);
      }
    });
  }

  readonly lookupForm = new FormGroup({
    id: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(EMAIL_PATTERN),
      ],
    }),
  });

  isFieldInvalid(field: 'name' | 'email' | 'company' | 'message'): boolean {
    const control = this.leadForm.controls[field];
    return (control.touched || control.dirty) && control.invalid;
  }

  isFieldValid(field: 'name' | 'email' | 'company'): boolean {
    const control = this.leadForm.controls[field];
    return (control.touched || control.dirty) && control.valid;
  }

  getNameError(): string | null {
    const ctrl = this.leadForm.controls.name;
    if (!(ctrl.touched || ctrl.dirty) || ctrl.valid) return null;
    const c = this.localeStore.bundle().contact;
    if (ctrl.hasError('required')) {
      return `${c.nameLabel} is required.`;
    }
    if (ctrl.hasError('minlength')) {
      return c.nameErrorMin;
    }
    return c.nameErrorInvalid;
  }

  getEmailError(): string | null {
    const ctrl = this.leadForm.controls.email;
    if (!(ctrl.touched || ctrl.dirty) || ctrl.valid) return null;
    const c = this.localeStore.bundle().contact;
    if (ctrl.hasError('required')) {
      return `${c.emailLabel} is required.`;
    }
    return c.emailErrorInvalid;
  }

  getCompanyError(): string | null {
    const ctrl = this.leadForm.controls.company;
    if (!(ctrl.touched || ctrl.dirty) || ctrl.valid) return null;
    const c = this.localeStore.bundle().contact;
    if (ctrl.hasError('required')) {
      return `${c.companyLabel} is required.`;
    }
    if (ctrl.hasError('minlength')) {
      return c.companyErrorMin;
    }
    return c.companyErrorInvalid;
  }

  isStep1Valid(): boolean {
    const { name, email, company } = this.leadForm.controls;
    return name.valid && email.valid && company.valid;
  }

  isStepComplete(step: number): boolean {
    if (step === 1) {
      return this.isStep1Valid();
    }
    if (step === 2) {
      return this.currentStep() > 2;
    }
    return this.latestConfirmation() !== null;
  }

  selectBudgetTier(tier: string): void {
    this.leadForm.controls.budget.setValue(tier);
  }

  toggleNda(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.needsNda.set(input.checked);
  }

  toggleMarketingOptIn(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.marketingOptIn.set(input.checked);
  }

  updateHoneypot(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.honeypotWebsite.set(input.value);
  }

  goToStep(step: number): void {
    if (step === 1) {
      this.currentStep.set(1);
      return;
    }
    if (step === 2 || step === 3) {
      if (!this.isStep1Valid()) {
        this.markStep1Touched();
        this.currentStep.set(1);
        return;
      }
      this.currentStep.set(step);
    }
  }

  advanceFromStep1(): void {
    this.markStep1Touched();
    if (this.isStep1Valid()) {
      this.currentStep.set(2);
    }
  }

  private markStep1Touched(): void {
    this.leadForm.controls.name.markAsTouched();
    this.leadForm.controls.email.markAsTouched();
    this.leadForm.controls.company.markAsTouched();
  }

  toggleStatusLookup(): void {
    this.statusLookupOpen.update((open) => !open);
  }

  async copyReferenceId(receiptId: string): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(receiptId);
      this.copiedReceiptId.set(true);
    }
  }

  startAnotherInquiry(): void {
    this.botService.clearAnalyses();
    this.copiedReceiptId.set(false);
    this.currentStep.set(1);
  }

  async onLookupSubmit(): Promise<void> {
    if (this.lookupForm.invalid) {
      this.lookupForm.markAllAsTouched();
      return;
    }
    this.lookupLoading.set(true);
    this.lookupError.set(null);
    this.lookupResult.set(null);
    const val = this.lookupForm.getRawValue();
    const res = await this.botService.lookupInquiryStatus(val.id, val.email);
    this.lookupLoading.set(false);
    if (res.error) {
      this.lookupError.set(res.error);
      return;
    }
    this.lookupResult.set(res.inquiry);
  }

  async onSubmit(): Promise<void> {
    if (this.leadForm.invalid) {
      this.leadForm.markAllAsTouched();
      if (!this.isStep1Valid()) {
        this.currentStep.set(1);
      }
      return;
    }

    const val = this.leadForm.getRawValue();
    this.copiedReceiptId.set(false);
    const result = await this.botService.analyzeLead({
      locale: this.localeStore.activeLocale(),
      name: val.name,
      email: val.email,
      company: val.company,
      roleTitle: val.roleTitle,
      serviceScope: val.serviceScope,
      budget: val.budget,
      timeline: this.activeTimeline(),
      needsNda: this.needsNda(),
      website: this.honeypotWebsite(),
      message: val.message,
      consentAccepted: val.consentAccepted,
    });
    if (result) {
      this.leadForm.patchValue({ message: '' });
    }
  }
}
