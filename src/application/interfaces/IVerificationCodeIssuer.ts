import { User } from '../../domain/entities/User';

export interface IssuedVerificationCode {
  sent: boolean;
  code: string;
}

export interface IVerificationCodeIssuer {
  issue(user: User, waitForDelivery?: boolean): Promise<IssuedVerificationCode>;
}
