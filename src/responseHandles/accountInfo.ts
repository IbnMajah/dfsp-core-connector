import { ILogger } from '@mojaloop/core-connector-lib';
import { ConnectorError } from '../errors';
import { TGamswitchNameEnquiryResponse } from '../types';

export class AccountInfoResponseHandler {
    constructor(
        private readonly response: TGamswitchNameEnquiryResponse,
        private readonly accountId: string,
        private readonly logger: ILogger,
    ) {}

    static handleError(error: any, accountId: string, logger: ILogger): never {
        logger.error(`Error getting party account information`, { accountId: accountId, error: error });
        
        if (error.isAxiosError) {
            throw new ConnectorError(error.message, { mlCode: error.mlCode, httpCode: error.httpCode });
        }

        if (error instanceof ConnectorError) {
            throw error;
        }

        const httpError = error as any;
        if (httpError?.response?.data) {
            const errorResponseData = httpError.response.data as TGamswitchNameEnquiryResponse;

            const errorResponseCodes = ["2", "4", "7", "8", "14", "16"];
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
            `Failed to get party account information: ${httpError?.message || 'Unknown error'}`,
            '3200',
            500
        );
    }

    handle(): TGamswitchNameEnquiryResponse {
        const responseData = this.response;

        const errorResponseCodes = ["2", "4", "7", "8", "14", "16"];
        if (errorResponseCodes.includes(responseData.responseCode)) {
            this.logger.error(`CBS error response code`, { responseCode: responseData.responseCode, responseDescription: responseData.responseDescription });
            throw ConnectorError.cbsResponseError(
                `CBS error response: ${responseData.responseDescription || 'Unknown error'}`,
                '2000',
                500
            );
        }

        if (responseData.responseCode !== '00') {
            this.logger.error(`CBS response not successful`, { responseCode: responseData.responseCode, responseDescription: responseData.responseDescription });
            throw ConnectorError.cbsUnsuccessfulResponse(
                `CBS response not successful: ${responseData.responseDescription || 'Unknown error'}`,
                '3200',
                500
            );
        }

        return responseData;
    }
}