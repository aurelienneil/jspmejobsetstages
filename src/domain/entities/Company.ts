export interface Company {
  id: string;
  name: string;
  description: string;
  industry: string;  // Secteur (ex. "Tech", "Retail")
  address: {
    street: string;
    city: string;
    postalCode: string;
  };
  website?: string;
  logoUrl?: string;  // Firebase Storage
  recruiterId: string;  // User.id principal
  isVerified: boolean;  // Vérifié par admin
  createdAt: Date;
  updatedAt: Date;
}