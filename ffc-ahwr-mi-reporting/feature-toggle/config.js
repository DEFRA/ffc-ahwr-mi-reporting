const Joi = require("joi");

function buildFeatureToggleConfig() {
  // Define config schema
  const schema = Joi.object({
    sharePoint: {
      enabled: Joi.boolean().optional().default(false),
    },
    poultryReleaseDate: Joi.string().optional(),
    agreementStartDateColumnsReleaseDate: Joi.string().allow("").optional(),
    // An invalid value switches the column off rather than stopping the report
    withdrawalRequestEnabled: Joi.boolean()
      .optional()
      .default(false)
      .failover(false),
    useLocalEmulator: Joi.boolean().optional().default(false),
  });

  // Build config
  const config = {
    sharePoint: {
      enabled: process.env.SHAREPOINT_ENABLED,
    },
    poultryReleaseDate: process.env.POULTRY_RELEASE_DATE,
    agreementStartDateColumnsReleaseDate:
      process.env.AGREEMENT_START_DATE_COLUMNS_RELEASE_DATE,
    withdrawalRequestEnabled: process.env.WITHDRAWAL_REQUEST_ENABLED,
    useLocalEmulator: process.env.USE_LOCAL_EMULATOR,
  };

  // Validate config
  const result = schema.validate(config, {
    abortEarly: false,
  });

  // Throw if config is invalid
  if (result.error) {
    throw new Error(
      `The feature toggle config is invalid: ${result.error.message}`,
    );
  }

  return result.value;
}

module.exports = buildFeatureToggleConfig();
