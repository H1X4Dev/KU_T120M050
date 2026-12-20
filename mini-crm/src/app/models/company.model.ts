export interface ContactPerson {
  readonly firstName: string;
  readonly lastName: string;
  readonly position: string;
  readonly phone: string;
}

export interface CompanyInput {
  readonly companyName: string;
  readonly companyCode: string;
  readonly vatCode: string;
  readonly address: string;
  readonly email: string;
  readonly phone: string;
  readonly contacts: readonly ContactPerson[];
}

export interface Company extends CompanyInput {
  readonly id: string;
  readonly createdAt: number;
}
