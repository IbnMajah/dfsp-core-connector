import { IHTTPClient, AxiosClientFactory, ICbsClient, logger, coreConnectorServiceFactory, Party } from "@mojaloop/core-connector-lib";
import { dfspConfig } from "../../src/config";
import { MockCBSClient } from "../../src/CBSClient";
import { ConnectorError } from "../../src/errors";

export type TBlueBankConfig = {
    BLUE_BANK_URL: string;
    BLUE_BANK_CLIENT_ID: string;
    BLUE_BANK_CLIENT_SECRET: string;
}

const httpClient: IHTTPClient = AxiosClientFactory.createAxiosClientInstance();

import { quoteRequestDTO, reserveTransferDTO } from "../fixtures";


if (!dfspConfig.cbs) {
    throw ConnectorError.cbsConfigUndefined("CBS Config Not defined. Please fix the configuration in config.ts", "0", 0);
}

const cbsClient: ICbsClient = new MockCBSClient<TBlueBankConfig>(dfspConfig.cbs, httpClient, logger);
const coreConnector = coreConnectorServiceFactory({ cbsClient: cbsClient, config: dfspConfig });

const SDK_URL = 'http://localhost:3003';
// const IDVALUE = 'http://localhost:3004';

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
            expect(response.data.displayName).toBeDefined;
        });

        test("Quote Requests", async () => {
            const quote = await cbsClient.getQuote(quoteRequestDTO("256781666410"));
            expect(quote.payeeFspFeeAmount).toBeDefined();
        });

        test("Transfers Reserve", async () => {
            const reserveRes = await cbsClient.reserveFunds(reserveTransferDTO("1"));
            expect(reserveRes.transferState).toEqual("RESERVED");
        });

        test("Transfers Commit", async () => {
            logger.error("Write Transfers Commit Test");
        });

    });
});