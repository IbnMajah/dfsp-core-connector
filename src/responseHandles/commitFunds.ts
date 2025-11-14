import { ILogger, TtransferPatchNotificationRequest } from '@mojaloop/core-connector-lib';
import { ConnectorError } from '../errors';
import { TGamswitchTransferResponse } from '../types';

export class CommitFundsResponseHandler {
    constructor(
        private readonly response: TGamswitchTransferResponse,
        private readonly transferUpdate: TtransferPatchNotificationRequest,
        private readonly transferId: string,
        private readonly logger: ILogger,
    ) {}

    static handleError(error: any, transferId: string, logger: ILogger): never {
        logger.error(`Error committing funds`, { transferId: transferId, error: error });

        if (error.isAxiosError) {
            throw new ConnectorError(error.message, { mlCode: error.mlCode, httpCode: error.httpCode });
        }

        if (error instanceof ConnectorError) {
            throw error;
        }

        const httpError = error as any;
        if (httpError?.response?.data) {
            const errorResponseData = httpError.response.data as TGamswitchTransferResponse;

            if (errorResponseData.responseCode && errorResponseData.responseCode !== '00') {
                logger.error(`CBS transfer commit error response`, { responseCode: errorResponseData.responseCode, responseDescription: errorResponseData.responseDescription });
                throw ConnectorError.cbsUnsuccessfulResponse(
                    `Transaction to beneficiary failed: ${errorResponseData.responseDescription || 'Unknown error'}`,
                    '3200',
                    500
                );
            }
        }

        throw ConnectorError.cbsUnsuccessfulResponse(
            `Failed to commit funds: ${httpError?.message || 'Unknown error'}`,
            '3200',
            500
        );
    }

    handle(): void {
        const responseData = this.response;

        if (responseData.responseCode !== '00') {
            this.logger.error(`CBS transfer commit response not successful`, { responseCode: responseData.responseCode, responseDescription: responseData.responseDescription });
            throw ConnectorError.cbsUnsuccessfulResponse(
                `Transaction to beneficiary failed: ${responseData.responseDescription || 'Unknown error'}`,
                '3200',
                500
            );
        }

        this.logger.info(`Funds committed successfully`, {
            transferId: this.transferId,
            responseCode: responseData.responseCode,
            responseDescription: responseData.responseDescription,
        });
    }
}

