import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import {
  AbstractControl,
  FormGroupDirective,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CompaniesService } from '../../../services/companies.service';

@Component({
  selector: 'app-company-new',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSnackBarModule,
  ],
  templateUrl: './company-new.html',
  styleUrl: './company-new.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyNew {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly companiesService = inject(CompaniesService);
  private readonly formDirective = viewChild(FormGroupDirective);

  protected readonly successMessage = signal<string | null>(null);

  protected readonly form = this.builder.group({
    companyName: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(30), Validators.pattern(/.*\S.*/)],
    ],
    companyCode: ['', Validators.pattern(/^[0-9]+$/)],
    vatCode: ['', this.validateVatCode],
    address: [''],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', Validators.pattern(/^\+370[0-9]{6,8}$/)],
    contacts: this.builder.array([this.createContact()]),
  });

  protected get contacts() {
    return this.form.controls.contacts;
  }

  private createContact() {
    const requiredText = [Validators.required, Validators.pattern(/.*\S.*/)];
    return this.builder.group({
      firstName: ['', requiredText],
      lastName: ['', requiredText],
      position: ['', requiredText],
      phone: ['', requiredText],
    });
  }

  private validateVatCode(control: AbstractControl): ValidationErrors | null {
    const value: string = control.value;
    return !value || /^(?:LT)?[0-9]+$/.test(value) ? null : { vatCode: true };
  }

  protected addContact(): void {
    this.contacts.push(this.createContact());
  }

  protected removeContact(index: number): void {
    if (this.contacts.length > 1) {
      this.contacts.removeAt(index);
    }
  }

  protected dismissSuccess(): void {
    this.successMessage.set(null);
  }

  protected async register(): Promise<void> {
    if (this.companiesService.saving()) {
      return;
    }

    this.successMessage.set(null);
    this.companiesService.clearSaveError();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    const companyName = payload.companyName.trim();
    const saved = await this.companiesService.addCompany(payload);

    if (saved) {
      this.resetForm();
      const message = `Įmonė „${companyName}“ sėkmingai išsaugota duomenų bazėje.`;
      this.successMessage.set(message);
      this.snackBar.open(message, 'Uždaryti', { duration: 5000 });
    }
  }

  private resetForm(): void {
    while (this.contacts.length > 1) {
      this.contacts.removeAt(this.contacts.length - 1);
    }

    const directive = this.formDirective();
    if (directive) {
      directive.resetForm();
    } else {
      this.form.reset();
    }
  }
}
