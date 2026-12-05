import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';

import type { UserEntity } from '../entities/user.entity';
import { UserService } from '../user/user.service';

import { AuthService } from './auth.service';
import { EmailConfirmationService } from './email-confirmation/email-confirmation.service';

// Подменяем модули с тяжёлыми зависимостями (TypeORM, S3, mail-шаблоны .tsx)
jest.mock('../user/user.service', () => ({ UserService: class {} }));
jest.mock('./email-confirmation/email-confirmation.service', () => ({
  EmailConfirmationService: class {},
}));
jest.mock('argon2', () => ({ verify: jest.fn() }));

type UserServiceMock = jest.Mocked<
  Pick<UserService, 'findByEmail' | 'findByUsername' | 'create'>
>;
type EmailConfirmationMock = jest.Mocked<
  Pick<EmailConfirmationService, 'sendVerificationToken'>
>;

const makeUser = (overrides: Partial<UserEntity> = {}): UserEntity =>
  ({
    id: 'user-id',
    username: 'yan',
    email: 'yan@example.com',
    password: 'hashed',
    isEmailVerified: true,
    ...overrides,
  }) as UserEntity;

describe('AuthService', () => {
  let service: AuthService;
  let userService: UserServiceMock;
  let emailConfirmation: EmailConfirmationMock;
  const verifyMock = argon2.verify as jest.MockedFunction<typeof argon2.verify>;

  const dto = {
    username: 'yan',
    email: 'yan@example.com',
    password: 'secret1',
  };

  beforeEach(async () => {
    userService = {
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      create: jest.fn(),
    };
    emailConfirmation = { sendVerificationToken: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: EmailConfirmationService, useValue: emailConfirmation },
        { provide: ConfigService, useValue: { getOrThrow: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    verifyMock.mockReset();
  });

  describe('register', () => {
    it('creates user and sends verification email', async () => {
      const user = makeUser({ isEmailVerified: false });
      userService.findByEmail.mockResolvedValue(null);
      userService.findByUsername.mockResolvedValue(null);
      userService.create.mockResolvedValue(user);

      await expect(service.register(dto)).resolves.toBe(user);
      expect(userService.create).toHaveBeenCalledWith(dto);
      expect(emailConfirmation.sendVerificationToken).toHaveBeenCalledWith(
        user,
      );
    });

    it('rejects duplicate email', async () => {
      userService.findByEmail.mockResolvedValue(makeUser());

      await expect(service.register(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(userService.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate username', async () => {
      userService.findByEmail.mockResolvedValue(null);
      userService.findByUsername.mockResolvedValue(makeUser());

      await expect(service.register(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('validateUser', () => {
    it('returns user for valid credentials', async () => {
      const user = makeUser();
      userService.findByUsername.mockResolvedValue(user);
      verifyMock.mockResolvedValue(true);

      await expect(service.validateUser('yan', 'secret1')).resolves.toBe(user);
    });

    it('rejects unknown user', async () => {
      userService.findByUsername.mockResolvedValue(null);

      await expect(service.validateUser('ghost', 'x')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects wrong password', async () => {
      userService.findByUsername.mockResolvedValue(makeUser());
      verifyMock.mockResolvedValue(false);

      await expect(service.validateUser('yan', 'bad')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('rejects unverified email', async () => {
      userService.findByUsername.mockResolvedValue(
        makeUser({ isEmailVerified: false }),
      );
      verifyMock.mockResolvedValue(true);

      await expect(service.validateUser('yan', 'secret1')).rejects.toThrow(
        'email is not verified',
      );
    });
  });
});
