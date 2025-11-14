import { IHTTPClient, AxiosClientFactory, ICbsClient, logger, coreConnectorServiceFactory, Party, TtransferRequest, TtransferResponse, TtransferPatchNotificationRequest, TQuoteRequest, TQuoteResponse } from "@mojaloop/core-connector-lib";
import { dfspConfig } from "../../src/config";
import { MockCBSClient } from "../../src/CBSClient";
import { ConnectorError } from "../../src/errors";

export type TBlueBankConfig = {
    BLUE_BANK_URL: string;
    BLUE_BANK_CLIENT_ID: string;
    BLUE_BANK_CLIENT_SECRET: string;
}
import { quoteRequestDTO, reserveTransferDTO, transferNotificationDTO } from "../fixtures";

const httpClient: IHTTPClient = AxiosClientFactory.createAxiosClientInstance();


if (!dfspConfig.cbs) {
    throw ConnectorError.cbsConfigUndefined("CBS Config Not defined. Please fix the configuration in config.ts", "0", 0);
}

const cbsClient: ICbsClient = new MockCBSClient<TBlueBankConfig>(dfspConfig.cbs, httpClient, logger);
const coreConnector = coreConnectorServiceFactory({ cbsClient: cbsClient, config: dfspConfig });

const SDK_URL = 'http://localhost:3003';
const IDVALUE = 'http://localhost:3004';

describe("Core Connector Tests", () => {
    beforeAll(async () => {
        await coreConnector.start();
    });

    afterAll(async () => {
        await coreConnector.stop();
    });

    describe("Incoming Payments", () => {
        test("Get Parties", async () => {
            const response = await httpClient.get<Party>(`${SDK_URL}/parties/MSISDN/90304334343`);
            expect(response.data.displayName).toBeDefined();
        });

        test("Quote Requests", async () => {
            const response = await httpClient.post<TQuoteRequest, TQuoteResponse>(`${SDK_URL}/quoterequests`, quoteRequestDTO("256781666410"));
            expect(response.data.payeeFspFeeAmount).toBeDefined();
        });

        test("Transfers Reserve", async () => {
            try {
                const response = await httpClient.post<TtransferRequest, TtransferResponse>(`${SDK_URL}/transfers`, reserveTransferDTO("400"));
                logger.error(`Response`, response.data);
                expect(response.data.transferState).toBe("RESERVED");
            } catch (error) {
                logger.error(`Error reserving funds`, { error: error });
                throw error;
            }
        });

        test("Transfers Commit", async () => {
            try {
                const response = await httpClient.put(`${SDK_URL}/transfers/${crypto.randomUUID()}`, transferNotificationDTO("100"));
                // expect(response.data).toBeDefined();
            } catch (error) {
                logger.error(`Error committing funds`, { error: error });
                throw error;
            }
        });

    });
});