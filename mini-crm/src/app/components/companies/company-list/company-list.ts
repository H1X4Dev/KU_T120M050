import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import type { Company } from '../../../models/company.model';
import { CompaniesService } from '../../../services/companies.service';

@Component({
  selector: 'app-company-list',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatExpansionModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './company-list.html',
  styleUrl: './company-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyList {
  private readonly snackBar = inject(MatSnackBar);
  protected readonly companiesService = inject(CompaniesService);

  protected isDeleting(id: string): boolean {
    return this.companiesService.deletingIds().includes(id);
  }

  protected async removeCompany(company: Company): Promise<void> {
    const deleted = await this.companiesService.deleteCompany(company.id);
    if (deleted) {
      this.snackBar.open(`Įmonė „${company.companyName}“ pašalinta.`, 'Uždaryti', {
        duration: 4000,
      });
    }
  }
}
