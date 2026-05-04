/** Desactiva el AuthGuard global de Better Auth durante tests e2e (sin cookies). */
process.env.E2E_NO_AUTH = 'true';

/** El paquete @thallesp/nestjs-better-auth se publica como ESM (.mjs); Jest en CJS falla al importarlo. */
jest.mock('@thallesp/nestjs-better-auth', () => ({
  AuthModule: {
    forRoot: () => ({
      module: class StubBetterAuthModule {},
      global: true,
      imports: [],
      controllers: [],
      providers: [],
      exports: [],
    }),
  },
  AllowAnonymous: () => jest.fn(),
  OptionalAuth: () => jest.fn(),
  Session: jest.fn(),
  AuthGuard: class StubAuthGuard {},
  AuthService: class StubAuthService {},
}));
