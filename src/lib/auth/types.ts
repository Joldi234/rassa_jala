export type ActionResult = {
  ok: boolean;
  error?: string;
  message?: string;
  errors?: Record<string, string>;
  route?: string;
  requiresConfirmation?: boolean;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type RegistrationInput = {
  email: string;
  password: string;
  phone: string;
  role: string;
  firstName: string;
  lastName: string;
  motherLastName: string;
  birthDate: string;
  sex: string;
  address: string;
  localityId: string;
};

export type ProfileInput = Omit<
  RegistrationInput,
  "email" | "password" | "role"
>;

export type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
};

export type RecoveryInput = {
  tokenHash: string;
  password: string;
};
