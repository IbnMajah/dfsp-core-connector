import 'dotenv/config';
import {
    ICbsClient,
    IHTTPClient,
    ILogger,
    Party,
    TCBSConfig,
    TCBSUpdateSendMoneyRequest,
    TGetKycArgs,
    TPayeeExtensionListEntry,
    TQuoteRequest,
    TQuoteResponse,
    TtransferContinuationResponse,
    TtransferErrorResponse,
    TtransferPatchNotificationRequest,
    TtransferRequest,
    TtransferResponse,
} from '@mojaloop/core-connector-lib';
import { randomUUID } from 'crypto';
import { TBlueBankConfig } from '.';
import { ConnectorError } from './errors';
import { AccountInfoResponseHandler } from './responseHandles/accountInfo';
import { CommitFundsResponseHandler } from './responseHandles/commitFunds';
import { QuoteResponseHandler } from './responseHandles/quote';
import { ReserveFundsResponseHandler } from './responseHandles/reserveFunds';
import { TGamswitchNameEnquiryResponse, TGamswitchTransferCommitResponse, TGamswitchTransferRequest, TGamswitchTransferResponse } from './types';

const { GAMSWITCH_BASE_URL, GAMSWITCH_PORT } = process.env;
if (!GAMSWITCH_BASE_URL || !GAMSWITCH_PORT) {
    throw new Error('GAMSWITCH_BASE_URL and GAMSWITCH_PORT must be set');
}


export class MockCBSClient<D> implements ICbsClient {
    cbsConfig: TCBSConfig<TBlueBankConfig>;
    httpClient: IHTTPClient;
    logger: ILogger;

    constructor(cbsConfig: TCBSConfig<TBlueBankConfig>, httpClient: IHTTPClient, logger: ILogger) {
        this.cbsConfig = cbsConfig;
        this.httpClient = httpClient;
        this.logger = logger;
    }

    async getAccountInfo(deps: TGetKycArgs): Promise<Party> {
        this.logger.info(`Getting party account information`, deps.accountId);
        try {
            const response = await this.httpClient.get<TGamswitchNameEnquiryResponse>(`${GAMSWITCH_BASE_URL}:${GAMSWITCH_PORT}/gam/switch/incoming/nameCheck/${deps.accountId}`);

            const handler = new AccountInfoResponseHandler(response.data, deps.accountId, this.logger);
            const validatedResponse = handler.handle();

            return this.getPartyResponse(validatedResponse, deps.accountId);

        } catch (error) {
            AccountInfoResponseHandler.handleError(error, deps.accountId, this.logger);
        }
    }

    getPartyResponse(response: TGamswitchNameEnquiryResponse, accountNumber: string): Party {
        return {
            dateOfBirth: "",
            displayName: response.accountHolderName,
            extensionList: this.getAccountDiscoveryExtensionLists(),
            firstName: response.accountHolderName.split(' ')[0],
            lastName: response.accountHolderName.split(' ')[1],
            middleName: "",
            type: "CUSTOMER",
            kycInformation: JSON.stringify(response),
            idType: this.cbsConfig.SUPPORTED_ID_TYPE,
            idValue: accountNumber,
        };
    }

    getAccountDiscoveryExtensionLists(): TPayeeExtensionListEntry[] {
        return [
            {
                key: 'Rpt.UpdtdPtyAndAcctId.Agt.FinInstnId.LEI',
                value: '01HTZ7V7JEMZ6NR90YKE6XK2X3',
            },
        ];
    }

    async getQuote(quoteRequest: TQuoteRequest): Promise<TQuoteResponse> {
        this.logger.info(`Processing quoteRequest`, quoteRequest);
        try {
            const nameCheckResponse = await this.httpClient.get<TGamswitchNameEnquiryResponse>(`${GAMSWITCH_BASE_URL}:${GAMSWITCH_PORT}/gam/switch/incoming/nameCheck/${quoteRequest.to.idValue}`);
            
            const nameCheckHandler = new AccountInfoResponseHandler(nameCheckResponse.data, quoteRequest.to.idValue, this.logger);
            nameCheckHandler.handle();

            const initialQuoteResponse = this.createInitialQuoteResponse(nameCheckResponse.data, quoteRequest);

            const handler = new QuoteResponseHandler(initialQuoteResponse, quoteRequest, quoteRequest.to.idValue, this.logger);
            return handler.handle();

        } catch (error) {
            QuoteResponseHandler.handleError(error, quoteRequest.to.idValue, this.logger);
        }
    }

    private createInitialQuoteResponse(nameCheckResponse: TGamswitchNameEnquiryResponse, quoteRequest: TQuoteRequest): TQuoteResponse {
        return {
            expiration: quoteRequest.expiration || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
            extensionList: quoteRequest.extensionList || [],
            geoCode: quoteRequest.geoCode,
            payeeFspCommissionAmount: '0.00',
            payeeFspCommissionAmountCurrency: quoteRequest.currency || 'GMD',
            payeeFspFeeAmount: '0.00',
            payeeFspFeeAmountCurrency: quoteRequest.currency || 'GM',
            payeeReceiveAmount: quoteRequest.amount || '0.00',
            payeeReceiveAmountCurrency: quoteRequest.currency || 'MWK',
            quoteId: quoteRequest.quoteId || randomUUID(),
            transactionId: quoteRequest.transactionId || randomUUID(),
            transferAmount: quoteRequest.amount || '0.00',
            transferAmountCurrency: quoteRequest.currency || 'MWK',
        };
    }

    async reserveFunds(transfer: TtransferRequest): Promise<TtransferResponse> {
        this.logger.info(`Reserving funds for transfer request`, transfer);
        try {
            const nameCheckResponse = await this.httpClient.get<TGamswitchNameEnquiryResponse>(`${GAMSWITCH_BASE_URL}:${GAMSWITCH_PORT}/gam/switch/incoming/nameCheck/${transfer.to.idValue}`);
            
            const nameCheckHandler = new AccountInfoResponseHandler(nameCheckResponse.data, transfer.to.idValue, this.logger);
            nameCheckHandler.handle();

            const initialTransferResponse = this.createInitialTransferResponse(nameCheckResponse.data, transfer);

            const handler = new ReserveFundsResponseHandler(initialTransferResponse, transfer, transfer.to.idValue, this.logger);
            return handler.handle() as TtransferResponse;

        } catch (error) {
            ReserveFundsResponseHandler.handleError(error, transfer.to.idValue, this.logger);
        }
    }

    private createInitialTransferResponse(nameCheckResponse: TGamswitchNameEnquiryResponse, transfer: TtransferRequest): TGamswitchTransferCommitResponse {
        return {
            completedTimestamp: new Date().toISOString(),
            fulfilment: transfer.transferId || randomUUID(),
            homeTransactionId: transfer.transferId || randomUUID(),
            transferState: "RESERVED",
        };
    }

    async unreserveFunds(transferUpdate: TtransferPatchNotificationRequest): Promise<void> {
        this.logger.info(`Unreserving funds for request `, transferUpdate);
        return Promise.resolve();
    }

    async commitReservedFunds(transferUpdate: TtransferPatchNotificationRequest): Promise<void> {
        this.logger.info(`Committing funds for request `, transferUpdate);
        try {
            const transferId = transferUpdate?.prepare?.body?.transferId || '';
            const transferRequest = this.getIncominReq(transferUpdate);
            const response = await this.httpClient.post<TGamswitchTransferRequest, TGamswitchTransferResponse>(
                `${GAMSWITCH_BASE_URL}:${GAMSWITCH_PORT}/gam/switch/incoming/transfer`,
                transferRequest
            );

            if (response.data.responseCode !== '00') {
                throw ConnectorError.cbsUnsuccessfulResponse(
                    `Transaction to beneficiary failed: ${response.data.responseDescription || 'Unknown error'}`,
                    '5101',
                    500
                );
            }

            const handler = new CommitFundsResponseHandler(response.data, transferUpdate, transferId, this.logger);
            handler.handle();

        } catch (error) {
            this.logger.error(`Error committing funds`, { error: error });
            const transferId = transferUpdate?.prepare?.body?.transferId || '';
            CommitFundsResponseHandler.handleError(error, transferId, this.logger);
        }
    }

    getIncominReq(transfer: TtransferPatchNotificationRequest): TGamswitchTransferRequest {
        if (!transfer.prepare) {
            throw new Error("Prepare is required");
        }
        const prepare: TtransferRequest = transfer.prepare.body as unknown as TtransferRequest;
        return {
            fromAccount: prepare.from.idValue,
            toAccount: prepare.to.idValue,
            narration: prepare.note || "Transfer",
            amount: (prepare.amount as unknown as { amount: string }).amount,
            uniqueReferenceNumber: prepare.transferId,
        } as TGamswitchTransferRequest;
    }

    async handleRefund(
        updateSendMoneyDeps: TCBSUpdateSendMoneyRequest,
        transferId: string,
        transferRes: TtransferErrorResponse,
    ): Promise<void> {
        this.logger.info(`Processing refund for req ${updateSendMoneyDeps} and transferId ${transferId}`);
        // TODO: define how to release funds back to sender account
    }
}
