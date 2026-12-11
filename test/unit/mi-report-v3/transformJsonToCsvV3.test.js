const config = require("../../../ffc-ahwr-mi-reporting/feature-toggle/config");
const {
  PIG_GENETIC_SEQUENCING_VALUES,
} = require("../../../ffc-ahwr-mi-reporting/mi-report-v3/pig-genetic-sequencing-values");
const {
  transformEventToCsvV3,
  buildColumns,
  defaultColumns,
  flagColumns,
  multiHerdsColumns,
  pigUpdatesColumns,
  pigsAndPaymentsColumns,
  poultryColumns,
  withdrawalColumns,
} = require("../../../ffc-ahwr-mi-reporting/mi-report-v3/transformJsonToCsvV3");
const mockContext = require("../../mock/mock-context");
const { randomUUID } = require("node:crypto");

jest.mock("@azure/storage-blob");
jest.mock("fs");

const consoleSpy = jest.spyOn(mockContext.log, "error");

/** @param {string} csvRow @param {string[]} columnNames */
const getColumnValues = (csvRow, columnNames) => {
  const columns = buildColumns();
  const values = csvRow.split(",");
  return columnNames.map((columnName) => values[columns.indexOf(columnName)]);
};

describe("transformEventToCsvV3", () => {
  afterEach(() => {
    consoleSpy.mockReset();
    config.poultryReleaseDate = undefined;
    config.agreementStartDateColumnsReleaseDate = undefined;
  });

  test("returns undefined when no event provided", async () => {
    const result = transformEventToCsvV3(undefined, mockContext);

    expect(consoleSpy).toHaveBeenCalledWith("No event provided");
    expect(result).toBeUndefined();
  });

  test("returns csv row when event provided", async () => {
    const event = {
      partitionKey: "123456",
      SessionId: "789123456",
      EventType: "farmerApplyData-organisation",
      EventRaised: new Date().toISOString(),
      Payload:
        '{"type":"farmerApplyData-organisation","message":"Session set for farmerApplyData and organisation.","data":{"reference":"TEMP-1234-ABCD","organisation":{"sbi":"123456","farmerName":"Farmer Brown","name":"Brown Cow Farm","email":"brown@test.com.test","orgEmail":"brownorg@test.com.test","address":"Yorkshire Moors,AB1 1AB,United Kingdom","crn":"0123456789","frn":"9876543210"}},"raisedBy":"brown@test.com.test","raisedOn":"2024-02-15T13:23:57.287Z"}',
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      "123456,789123456,farmerApplyData-organisation,Session set for farmerApplyData and organisation.,TEMP-1234-ABCD,,,,,123456,0123456789,9876543210,Farmer Brown,Brown Cow Farm,brown@test.com.test,brownorg@test.com.test,Yorkshire Moors AB1 1AB United Kingdom,brown@test.com.test,2024-02-15T13:23:57.287Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
    );
  });

  test("returns csv row with empty flag data when event provided", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456",
      SessionId: uuid,
      EventType: "farmerApplyData-organisation",
      EventRaised: new Date().toISOString(),
      Payload:
        '{"type":"farmerApplyData-organisation","message":"Session set for farmerApplyData and organisation.","data":{"reference":"TEMP-1234-ABCD","organisation":{"sbi":"123456","farmerName":"Farmer Brown","name":"Brown Cow Farm","email":"brown@test.com.test","orgEmail":"brownorg@test.com.test","address":"Yorkshire Moors,AB1 1AB,United Kingdom","crn":"0123456789","frn":"9876543210"}},"raisedBy":"brown@test.com.test","raisedOn":"2024-02-15T13:23:57.287Z"}',
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `123456,${uuid},farmerApplyData-organisation,Session set for farmerApplyData and organisation.,TEMP-1234-ABCD,,,,,123456,0123456789,9876543210,Farmer Brown,Brown Cow Farm,brown@test.com.test,brownorg@test.com.test,Yorkshire Moors AB1 1AB United Kingdom,brown@test.com.test,2024-02-15T13:23:57.287Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,`,
    );
  });

  test("returns undefined when event contains invalid JSON in Payload field", async () => {
    const event = {
      partitionKey: "123456",
      SessionId: "789123456",
      EventType: "farmerApplyData-organisation",
      EventRaised: new Date().toISOString(),
      Payload: "",
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(consoleSpy).toHaveBeenCalledWith(
      "Parse event error",
      expect.anything(),
      expect.anything(),
    );
    expect(result).toBeUndefined();
  });

  test("returns csv row when event isInCheckWithSubStatus", async () => {
    const event = {
      partitionKey: "123456",
      SessionId: "789123456",
      EventRaised: new Date().toISOString(),
      EventType: "application:status-updated:5",
      Payload:
        '{"type":"application:status-updated:5","message":"New stage execution has been created","data":{"reference":"AHWR-04DC-5073","statusId":5,"subStatus":"Recommend to pay"},"raisedBy":"someuser@email.com","raisedOn":"2024-01-19T15:32:07.574Z","timestamp":"2024-01-19T15:32:07.616Z"}',
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      "123456,789123456,application:status-updated:12,New stage execution has been created,AHWR-04DC-5073,,,,,,,,,,,,,someuser@email.com,2024-01-19T15:32:07.574Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,12,RECOMMENDED TO PAY,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,",
    );
  });

  describe("sheepTestResults", () => {
    test("sheepTestResults populated from manual override", async () => {
      const uuid = "3af96f82-a93c-40a5-a6b8-5c8daf8a556a";
      const event = {
        partitionKey: "123456",
        SessionId: uuid,
        EventType: "claim-sheepTestResults",
        EventRaised: new Date().toISOString(),
        Payload: JSON.stringify({
          type: "claim-sheepTestResults",
          message: "Claim data updated",
          raisedBy: "Admin2",
          raisedOn: "2025-03-28T12:06:37.489Z",
          data: JSON.parse(
            '{ "applicationReference": "IAHW-414E-A563", "reference": "FUSH-847A-8D52", "updatedProperty": "sheepTestResults", "newValue": [{"result": "clinicalSymptomsPresent", "diseaseType": "liverFluke"}], "oldValue": [{"result": "clinicalSymptomsNotPresent", "diseaseType": "liverFluke"}], "note": "Test result manually amended from Liverfluke (symptoms not present) to Liverfluke (symptoms present)"}',
          ),
        }),
      };
      const resultAsColVals = (
        transformEventToCsvV3(event, mockContext) ?? ""
      ).split(",");

      const sheepResultValue = resultAsColVals[44];
      expect(sheepResultValue).toBe(
        "liverFluke  result clinicalSymptomsPresent",
      );
    });
  });

  describe("temp reference events", () => {
    test("Csv row does not contain temp reference when malformed key present", async () => {
      const event = {
        partitionKey: "123456",
        SessionId: "789123456",
        EventRaised: new Date().toISOString(),
        EventType: "tempReference-[object Object]",
        Payload:
          '{"type":"tempReference-[object Object]","message":"Session set for tempReference and [object Object].","data":{"reference":"IAHW-K9XY-SGYI","[object Object]":"TEMP-K9XY-SGYI","ip":"40.81.156.55"},"raisedBy":"nobody@noone.com.test","raisedOn":"2025-02-11T11:44:41.319Z"}',
      };

      const resultAsColVals = (
        transformEventToCsvV3(event, mockContext) ?? ""
      ).split(",");

      const eventTypeValue = resultAsColVals[2];
      const messageValue = resultAsColVals[3];
      const concreteRefValue = resultAsColVals[4];
      const tempRefValue = resultAsColVals[6];

      expect(eventTypeValue).toBe("tempReference-[object Object]");
      expect(messageValue).toBe(
        "Session set for tempReference and [object Object].",
      );
      expect(concreteRefValue).toBe("IAHW-K9XY-SGYI");
      expect(tempRefValue).toBe("");
    });

    test("Csv row contains temp reference when correct key present", async () => {
      const event = {
        partitionKey: "123456",
        SessionId: "789123456",
        EventRaised: new Date().toISOString(),
        EventType: "tempReference-tempReference",
        Payload:
          '{"type":"tempReference-tempReference","message":"Session set for tempReference and tempReference.","data":{"reference":"IAHW-K9XY-SGYI","tempReference":"TEMP-K9XY-SGYI","ip":"40.81.156.55"},"raisedBy":"nobody@noone.com.test","raisedOn":"2025-02-11T11:44:41.319Z"}',
      };

      const resultAsColVals = (
        transformEventToCsvV3(event, mockContext) ?? ""
      ).split(",");

      const eventTypeValue = resultAsColVals[2];
      const messageValue = resultAsColVals[3];
      const concreteRefValue = resultAsColVals[4];
      const tempRefValue = resultAsColVals[6];

      expect(eventTypeValue).toBe("tempReference-tempReference");
      expect(messageValue).toBe(
        "Session set for tempReference and tempReference.",
      );
      expect(concreteRefValue).toBe("IAHW-K9XY-SGYI");
      expect(tempRefValue).toBe("TEMP-K9XY-SGYI");
    });
  });

  test("returns csv row with flag reporting data", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456",
      SessionId: uuid,
      EventType: "application-flagged",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "application-flagged",
        message: "Application flagged",
        data: {
          flagId: "b6b76548-bd6e-45b3-b137-05d930004c9b",
          flagDetail: "Declined multi herds agreement",
          flagAppliesToMh: true,
        },
        raisedBy: "Jane Doe",
        raisedOn: "2025-03-28T12:06:37.489Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `123456,${uuid},application-flagged,Application flagged,,,,,,,,,,,,,,Jane Doe,2025-03-28T12:06:37.489Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,b6b76548-bd6e-45b3-b137-05d930004c9b,Declined multi herds agreement,true,,,,,,,,,,,,,,,,,,,,,,,,,,,,`,
    );
  });

  test("returns csv row with multi herds data", async () => {
    const uuid = randomUUID();
    const tempHerdId = randomUUID();
    const herdId = randomUUID();
    const event = {
      partitionKey: "123456",
      SessionId: uuid,
      EventType: "herd-created",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "herd-created",
        message: "Herd created",
        data: {
          tempHerdId,
          herdId,
          herdVersion: 1,
          herdName: "Porkers",
          herdSpecies: "pigs",
          herdCph: "123456789",
          herdReasonManagementNeeds: true,
          herdReasonUniqueHealth: true,
          herdReasonDifferentBreed: true,
          herdReasonOtherPurpose: true,
          herdReasonKeptSeparate: true,
          herdReasonOnlyHerd: true,
          herdReasonOther: true,
        },
        raisedBy: "Admin",
        raisedOn: "2025-03-28T12:06:37.489Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `123456,${uuid},herd-created,Herd created,,,,,,,,,,,,,,Admin,2025-03-28T12:06:37.489Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,${tempHerdId},${herdId},1,Porkers,pigs,123456789,true,true,true,true,true,true,true,,,,,,,,,,,,,,`,
    );
  });

  test("returns some base information from the event when no data object is found in the payload", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456",
      SessionId: uuid,
      EventType: "application-created",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "application-created",
        message: "Application created",
        raisedBy: "Admin",
        raisedOn: "2025-03-28T12:06:37.489Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `123456,${uuid},application-created,Application created,,,,,,,,,,,,,,Admin,2025-03-28T12:06:37.489Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,`,
    );
  });

  describe("returns csv row with pig updates data", () => {
    test.each([...PIG_GENETIC_SEQUENCING_VALUES])(
      "for sequencing $value",
      async ({ value, label }) => {
        const uuid = randomUUID();
        const event = {
          partitionKey: "123456",
          SessionId: uuid,
          EventType: "herd-created",
          EventRaised: new Date().toISOString(),
          Payload: JSON.stringify({
            type: "claim-pigsGeneticSequencing",
            message: "Session set for claim and pigsGeneticSequencing.",
            data: {
              reference: "TEMP-CLAIM-HTPH-6CKK",
              applicationReference: "IAHW-8UZM-S5CE",
              pigsGeneticSequencing: value,
            },
            raisedBy: "peterevansu@snavereteps.com.test",
            raisedOn: "2025-07-16T14:39:06.571Z",
          }),
        };

        const result = transformEventToCsvV3(event, mockContext);

        expect(result).toBe(
          `123456,${uuid},claim-pigsGeneticSequencing,Session set for claim and pigsGeneticSequencing.,TEMP-CLAIM-HTPH-6CKK,IAHW-8UZM-S5CE,,,,,,,,,,,,peterevansu@snavereteps.com.test,2025-07-16T14:39:06.571Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,${label},,,,,,,,,,,`,
        );
      },
    );
  });

  test("returns csv row with number of blood samples data", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456",
      SessionId: uuid,
      EventType: "claim-numberOfBloodSamples",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "claim-numberOfBloodSamples",
        message: "Session set for claim and numberOfBloodSamples.",
        data: {
          reference: "TEMP-CLAIM-HTPH-6CKK",
          applicationReference: "IAHW-8UZM-S5CE",
          numberOfBloodSamples: 30,
        },
        raisedBy: "peterevansu@snavereteps.com.test",
        raisedOn: "2025-07-16T14:39:06.571Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `123456,${uuid},claim-numberOfBloodSamples,Session set for claim and numberOfBloodSamples.,TEMP-CLAIM-HTPH-6CKK,IAHW-8UZM-S5CE,,,,,,,,,,,,peterevansu@snavereteps.com.test,2025-07-16T14:39:06.571Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,30,,,,,,,,,`,
    );
  });

  test("returns csv row with poultry data", async () => {
    config.poultryReleaseDate = new Date("2025-04-25").toISOString();
    const uuid = randomUUID();
    const event = {
      partitionKey: "107663771",
      SessionId: uuid,
      EventType: "scheme-schemeType",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "scheme-schemeType",
        message: "Session set for fundingSelection and selectedFunding.",
        data: {
          schemeType: "IAHW",
        },
        raisedBy: "peterdancem@ecnadretepw.com.test",
        raisedOn: "2026-04-28T14:50:31.444Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(result).toBe(
      `107663771,${uuid},scheme-schemeType,Session set for fundingSelection and selectedFunding.,,,,,,,,,,,,,,peterdancem@ecnadretepw.com.test,2026-04-28T14:50:31.444Z,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,IAHW,,,,,,,,`,
    );
  });

  test("returns csv row with withdrawal data", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456789",
      SessionId: uuid,
      EventType: "claim-withdrawn",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "claim-withdrawn",
        message: "Claim withdrawn",
        data: {
          reference: "REBC-VA4R-TRL7",
          applicationReference: "IAHW-1234-APP1",
          status: "WITHDRAWN",
          withdrawalReason: "unintentionalTypingError",
          withdrawalDiscoveryMethod: "customerContactedRPA",
        },
        raisedBy: "admin",
        raisedOn: "2026-04-28T14:50:31.444Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(
      getColumnValues(result ?? "", [
        "withdrawalReason",
        "withdrawalDiscoveryMethod",
      ]),
    ).toEqual(["unintentionalTypingError", "customerContactedRPA"]);
  });

  test("returns csv row with biosecurity improvements data", async () => {
    const uuid = randomUUID();
    const event = {
      partitionKey: "123456789",
      SessionId: uuid,
      EventType: "claim-withdrawn",
      EventRaised: new Date().toISOString(),
      Payload: JSON.stringify({
        type: "claim-withdrawn",
        message: "Claim withdrawn",
        data: {
          reference: "REBC-VA4R-TRL7",
          applicationReference: "IAHW-1234-APP1",
          status: "WITHDRAWN",
          biosecurityImprovements: "yes",
        },
        raisedBy: "admin",
        raisedOn: "2026-04-28T14:50:31.444Z",
      }),
    };

    const result = transformEventToCsvV3(event, mockContext);

    expect(getColumnValues(result ?? "", ["biosecurityImprovements"])).toEqual([
      "yes",
    ]);
  });
});

describe("buildColumns", () => {
  test("it returns the correct columns", () => {
    expect(buildColumns()).toEqual([
      ...defaultColumns,
      ...flagColumns,
      ...multiHerdsColumns,
      ...pigUpdatesColumns,
      ...pigsAndPaymentsColumns,
      ...poultryColumns,
      ...withdrawalColumns,
    ]);
  });
});

describe("poultry field column mapping", () => {
  /** @param {string} csvRow @param {string} columnName */
  const getColumnValue = (csvRow, columnName) => {
    const columns = buildColumns();
    const index = columns.indexOf(columnName);
    return csvRow.split(",")[index];
  };

  /** @param {string} uuid @param {string} fieldName @param {string} fieldValue */
  const makePoultryEvent = (uuid, fieldName, fieldValue) => ({
    partitionKey: "123456789",
    SessionId: uuid,
    EventType: `claim-${fieldName}`,
    EventRaised: new Date().toISOString(),
    Payload: JSON.stringify({
      type: `claim-${fieldName}`,
      message: `Session set for claim and ${fieldName}.`,
      data: { [fieldName]: fieldValue },
      raisedBy: "test@test.com",
      raisedOn: "2026-04-28T14:50:31.444Z",
    }),
  });

  beforeEach(() => {
    config.poultryReleaseDate = new Date("2025-04-25").toISOString();
  });

  test("typesOfPoultry value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makePoultryEvent(randomUUID(), "typesOfPoultry", "broilers"),
      mockContext,
    );
    expect(getColumnValue(result ?? "", "typesOfPoultry")).toBe("broilers");
  });

  test("biosecurityChanges value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makePoultryEvent(randomUUID(), "biosecurityChanges", "yes"),
      mockContext,
    );
    expect(getColumnValue(result ?? "", "biosecurityChanges")).toBe("yes");
  });

  test("biosecurityChangesCost value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makePoultryEvent(randomUUID(), "biosecurityChangesCost", "500"),
      mockContext,
    );
    expect(getColumnValue(result ?? "", "biosecurityChangesCost")).toBe("500");
  });

  test("biosecurityUsefulness value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makePoultryEvent(randomUUID(), "biosecurityUsefulness", "veryUseful"),
      mockContext,
    );
    expect(getColumnValue(result ?? "", "biosecurityUsefulness")).toBe(
      "veryUseful",
    );
  });

  test("schemeExperienceInterview value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makePoultryEvent(randomUUID(), "schemeExperienceInterview", "positive"),
      mockContext,
    );
    expect(getColumnValue(result ?? "", "schemeExperienceInterview")).toBe(
      "positive",
    );
  });
});

describe("withdrawal field column mapping", () => {
  /** @param {string} uuid @param {string} fieldName @param {string} fieldValue */
  const makeWithdrawalEvent = (uuid, fieldName, fieldValue) => ({
    partitionKey: "123456789",
    SessionId: uuid,
    EventType: "claim-withdrawn",
    EventRaised: new Date().toISOString(),
    Payload: JSON.stringify({
      type: "claim-withdrawn",
      message: "Claim withdrawn",
      data: { [fieldName]: fieldValue },
      raisedBy: "admin",
      raisedOn: "2026-04-28T14:50:31.444Z",
    }),
  });

  test("withdrawalReason value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makeWithdrawalEvent(
        randomUUID(),
        "withdrawalReason",
        "unintentionalTypingError",
      ),
      mockContext,
    );
    expect(getColumnValues(result ?? "", ["withdrawalReason"])).toEqual([
      "unintentionalTypingError",
    ]);
  });

  test("withdrawalDiscoveryMethod value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makeWithdrawalEvent(
        randomUUID(),
        "withdrawalDiscoveryMethod",
        "customerContactedRPA",
      ),
      mockContext,
    );
    expect(
      getColumnValues(result ?? "", ["withdrawalDiscoveryMethod"]),
    ).toEqual(["customerContactedRPA"]);
  });

  describe("withdrawalDetails when withdrawal requests are disabled", () => {
    test("has no column", () => {
      expect(buildColumns()).not.toContain("withdrawalDetails");
    });

    test("leaves the value out of the row, even if the event carries it", () => {
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(
          randomUUID(),
          "withdrawalDetails",
          "Entered in error",
        ),
        mockContext,
      );
      expect(result).not.toContain("Entered in error");
      expect((result ?? "").split(",")).toHaveLength(buildColumns().length);
    });
  });

  describe("withdrawalDetails when withdrawal requests are enabled", () => {
    beforeEach(() => {
      config.withdrawalRequestEnabled = true;
    });

    afterEach(() => {
      config.withdrawalRequestEnabled = false;
      config.agreementStartDateColumnsReleaseDate = undefined;
    });

    test("is the last column, after agreementStartDate", () => {
      config.agreementStartDateColumnsReleaseDate = "2025-01-01T00:00:00.000Z";

      expect(buildColumns().slice(-2)).toEqual([
        "agreementStartDate",
        "withdrawalDetails",
      ]);
    });

    test("value maps to the correct column", () => {
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(
          randomUUID(),
          "withdrawalDetails",
          "Entered in error",
        ),
        mockContext,
      );
      expect(getColumnValues(result ?? "", ["withdrawalDetails"])).toEqual([
        "Entered in error",
      ]);
      expect((result ?? "").split(",")).toHaveLength(buildColumns().length);
    });

    test("is empty when the event does not carry it", () => {
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(randomUUID(), "withdrawalReason", "other"),
        mockContext,
      );
      expect(getColumnValues(result ?? "", ["withdrawalDetails"])).toEqual([
        "",
      ]);
    });

    test("has commas replaced with spaces, as for every column", () => {
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(randomUUID(), "withdrawalDetails", "first, second"),
        mockContext,
      );
      expect(getColumnValues(result ?? "", ["withdrawalDetails"])).toEqual([
        "first  second",
      ]);
    });

    test("has line breaks replaced with spaces, so the row is not split", () => {
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(
          randomUUID(),
          "withdrawalDetails",
          "first\r\nsecond\n\nthird",
        ),
        mockContext,
      );
      expect(result).not.toMatch(/[\r\n]/);
      expect(getColumnValues(result ?? "", ["withdrawalDetails"])).toEqual([
        "first second third",
      ]);
    });

    test("is kept in full when long", () => {
      const longText = "a".repeat(5000);
      const result = transformEventToCsvV3(
        makeWithdrawalEvent(randomUUID(), "withdrawalDetails", longText),
        mockContext,
      );
      expect(getColumnValues(result ?? "", ["withdrawalDetails"])).toEqual([
        longText,
      ]);
    });
  });

  test("biosecurityImprovements value maps to the correct column", () => {
    const result = transformEventToCsvV3(
      makeWithdrawalEvent(randomUUID(), "biosecurityImprovements", "yes"),
      mockContext,
    );
    expect(getColumnValues(result ?? "", ["biosecurityImprovements"])).toEqual([
      "yes",
    ]);
  });
});

describe("agreementStartDate column", () => {
  const makeCreatedAtEvent = () => ({
    partitionKey: "107663771",
    SessionId: randomUUID(),
    EventType: "application-createdAt",
    EventRaised: new Date().toISOString(),
    Payload: JSON.stringify({
      type: "application-createdAt",
      message: "Application data updated",
      data: {
        reference: "IAHW-8UZM-S5CE",
        applicationReference: "IAHW-8UZM-S5CE",
        updatedProperty: "createdAt",
        newValue: "2025-01-22T13:28:17.013Z",
      },
      raisedBy: "Admin2",
      raisedOn: "2026-05-12T10:20:34.857Z",
    }),
  });

  afterEach(() => {
    config.agreementStartDateColumnsReleaseDate = undefined;
  });

  test("column is absent when the release date is not set", () => {
    expect(buildColumns()).not.toContain("agreementStartDate");
  });

  test.each(["", "34/45/5193", "not-a-date"])(
    "column is absent when the release date is %p",
    (value) => {
      config.agreementStartDateColumnsReleaseDate = value;
      expect(buildColumns()).not.toContain("agreementStartDate");
    },
  );

  test("column is absent when the release date is in the future", () => {
    config.agreementStartDateColumnsReleaseDate = "2999-01-01T00:00:00.000Z";
    expect(buildColumns()).not.toContain("agreementStartDate");
  });

  test("column is last and populated from an application-createdAt event once released", () => {
    config.agreementStartDateColumnsReleaseDate = "2025-01-01T00:00:00.000Z";
    const columns = buildColumns();
    const result = transformEventToCsvV3(makeCreatedAtEvent(), mockContext);

    expect(columns[columns.length - 1]).toBe("agreementStartDate");
    expect(getColumnValues(result ?? "", ["agreementStartDate"])).toEqual([
      "2025-01-22T13:28:17.013Z",
    ]);
    expect((result ?? "").split(",")).toHaveLength(columns.length);
  });

  test("row has no extra cell before the release date", () => {
    const result = transformEventToCsvV3(makeCreatedAtEvent(), mockContext);
    expect((result ?? "").split(",")).toHaveLength(buildColumns().length);
  });
});
