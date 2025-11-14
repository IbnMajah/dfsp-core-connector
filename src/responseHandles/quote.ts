import { randomUUID } from 'crypto';
import { ILogger, TQuoteRequest, TQuoteResponse } from '@mojaloop/core-connector-lib';
import { ConnectorError } from '../errors';
import { TGamswitchNameEnquiryResponse, TGamswitchQuoteResponse } from '../types';

export class QuoteResponseHandler {
    constructor(
        private readonly response: TQuoteResponse,
        private readonly quoteRequest: TQuoteRequest,
        private readonly accountId: string,
        private readonly logger: ILogger,
    ) {}

    static handleError(error: any, accountId: string, logger: ILogger): never {
        logger.error(`Error processing quote request`, { accountId: accountId, error: error });

        if (error.isAxiosError) {
            throw new ConnectorError(error.message, { mlCode: error.mlCode, httpCode: error.httpCode });
        }

        if (error instanceof ConnectorError) {
            throw error;
        }

        const httpError = error as any;
        if (httpError?.response?.data) {
            const errorResponseData = httpError.response.data as TGamswitchNameEnquiryResponse;

            const errorResponseCodes = ['2', '4', '7', '8', '14', '16'];
            if (errorResponseData.responseCode && errorResponseCodes.includes(errorResponseData.responseCode)) {
                logger.error(`CBS error response code from HTTP error`, { responseCode: errorResponseData.responseCode, responseDescription: errorResponseData.responseDescription });
                throw ConnectorError.cbsResponseError(
                    `CBS error response: ${errorResponseData.responseDescription || 'Unknown error'}`,
                    '3200',
                    500
                );
            }

            if (errorResponseData.responseCode && errorResponseData.responseCode !== '00') {
                logger.error(`CBS unsuccessful response from HTTP error`, { responseCode: errorResponseData.responseCode, responseDescription: errorResponseData.responseDescription });
                throw ConnectorError.cbsUnsuccessfulResponse(
                    `CBS response not successful: ${errorResponseData.responseDescription || 'Unknown error'}`,
                    '3200',
                    500
                );
            }

            if (!errorResponseData.accountHolderName || errorResponseData.accountHolderName.trim() === '') {
                logger.error(`Party not found from HTTP error`, { accountId: accountId, responseCode: errorResponseData.responseCode });
                throw ConnectorError.partyNotFound(
                    `Party not found for account: ${accountId}`,
                    '3204',
                    404
                );
            }
        }

        throw ConnectorError.cbsUnsuccessfulResponse(
            `Failed to process quote request: ${httpError?.message || 'Unknown error'}`,
            '3200',
            500
        );
    }

    handle(): TQuoteResponse {
        const transferAmount = parseFloat(this.quoteRequest.amount || this.response.transferAmount || '0');
        const feePercentage = 0.01;
        const feeAmount = transferAmount * feePercentage;
        const receiveAmount = transferAmount - feeAmount;

        const currency = this.quoteRequest.currency || this.response.transferAmountCurrency || 'GMD';

        const quoteResponse: TQuoteResponse = {
            ...this.response,
            payeeFspCommissionAmount: feeAmount.toFixed(2),
            payeeFspCommissionAmountCurrency: currency,
            payeeFspFeeAmount: feeAmount.toFixed(2),
            payeeFspFeeAmountCurrency: currency,
            payeeReceiveAmount: receiveAmount.toFixed(2),
            payeeReceiveAmountCurrency: currency,
            transferAmount: transferAmount.toFixed(2),
            transferAmountCurrency: currency,
        };

        this.logger.info(`Quote calculated with 1% fee`, {
            transferAmount: transferAmount.toFixed(2),
            feeAmount: feeAmount.toFixed(2),
            receiveAmount: receiveAmount.toFixed(2),
            currency,
        });

        return quoteResponse;
    }
}

