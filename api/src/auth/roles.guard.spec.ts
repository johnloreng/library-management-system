import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: jest.Mocked<Reflector>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    guard = new RolesGuard(reflector);
  });

  function createMockContext(user?: { id: number; email: string; role: Role }): ExecutionContext {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows access when no roles metadata is required', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    const context = createMockContext({ id: 1, email: 'patron@library.org', role: Role.PATRON });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException when user is missing from request', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when PATRON accesses a LIBRARIAN-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext({ id: 2, email: 'patron@library.org', role: Role.PATRON });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('allows access when LIBRARIAN accesses a LIBRARIAN-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext({ id: 1, email: 'librarian@library.org', role: Role.LIBRARIAN });

    expect(guard.canActivate(context)).toBe(true);
  });
});

