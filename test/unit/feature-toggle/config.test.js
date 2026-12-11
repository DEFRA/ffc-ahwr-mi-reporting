const FEATURE_TOGGLE_PATH =
  "../../../ffc-ahwr-mi-reporting/feature-toggle/config";

describe("feature-toggle config", () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
    delete process.env.SHAREPOINT_ENABLED;
    delete process.env.WITHDRAWAL_REQUEST_ENABLED;
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  describe("withdrawalRequestEnabled", () => {
    test("defaults to false when WITHDRAWAL_REQUEST_ENABLED is not set", () => {
      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.withdrawalRequestEnabled).toBe(false);
    });

    test('is true when WITHDRAWAL_REQUEST_ENABLED is the string "true"', () => {
      process.env.WITHDRAWAL_REQUEST_ENABLED = "true";

      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.withdrawalRequestEnabled).toBe(true);
    });

    test('is false when WITHDRAWAL_REQUEST_ENABLED is the string "false"', () => {
      process.env.WITHDRAWAL_REQUEST_ENABLED = "false";

      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.withdrawalRequestEnabled).toBe(false);
    });

    test.each(["", "yes", "1", "$(WITHDRAWAL_REQUEST_ENABLED)"])(
      "is false, without throwing, when WITHDRAWAL_REQUEST_ENABLED is the invalid value %p",
      (value) => {
        process.env.WITHDRAWAL_REQUEST_ENABLED = value;

        const config = require(FEATURE_TOGGLE_PATH);

        expect(config.withdrawalRequestEnabled).toBe(false);
      },
    );
  });

  describe("sharePoint.enabled", () => {
    test("defaults to false when SHAREPOINT_ENABLED is not set", () => {
      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.sharePoint.enabled).toBe(false);
    });

    test('is true when SHAREPOINT_ENABLED is the string "true"', () => {
      process.env.SHAREPOINT_ENABLED = "true";

      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.sharePoint.enabled).toBe(true);
    });

    test('is false when SHAREPOINT_ENABLED is the string "false"', () => {
      process.env.SHAREPOINT_ENABLED = "false";

      const config = require(FEATURE_TOGGLE_PATH);

      expect(config.sharePoint.enabled).toBe(false);
    });

    test("throws when SHAREPOINT_ENABLED is not a valid boolean string", () => {
      process.env.SHAREPOINT_ENABLED = "yes";

      expect(() => require(FEATURE_TOGGLE_PATH)).toThrow(
        /feature toggle config is invalid/,
      );
    });
  });
});
