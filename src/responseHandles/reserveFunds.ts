import { randomUUID } from 'crypto';
import { ILogger, TtransferRequest } from '@mojaloop/core-connector-lib';
import { ConnectorError } from '../errors';
import { TGamswitchTransferCommitResponse } from '../types';

export class ReserveFundsResponseHandler {
    constructor(
        private readonly response: TGamswitchTransferCommitResponse,
        private readonly transferRequest: TtransferRequest,
        private readonly accountId: string,
        private readonly logger: ILogger,
    ) {}

    static handleError(error: any, accountId: string, logger: ILogger): never {
        logger.error(`Error reserving funds`, { accountId: accountId, error: error });

        if (error.isAxiosError) {
            throw new ConnectorError(error.message, { mlCode: error.mlCode, httpCode: error.httpCode });
        }

        if (error instanceof ConnectorError) {
            throw error;
        }

        const httpError = error as any;
        if (httpError?.response?.data) {
            const errorResponseData = httpError.response.data as any;
            
            if (errorResponseData.responseCode && errorResponseData.responseCode !== '00') {
                logger.error(`CBS transfer error response`, { responseCode: errorResponseData.responseCode, responseDescription: errorResponseData.responseDescription });
                throw ConnectorError.cbsUnsuccessfulResponse(
                    `CBS transfer response not successful: ${errorResponseData.responseDescription || 'Unknown error'}`,
                    '3200',
                    500
                );
            }
        }

        throw ConnectorError.cbsUnsuccessfulResponse(
            `Failed to reserve funds: ${httpError?.message || 'Unknown error'}`,
            '3200',
            500
        );
    }

    handle(): TGamswitchTransferCommitResponse {
        const responseData = this.response;

        const transferResponse: TGamswitchTransferCommitResponse = {
            homeTransactionId: responseData.homeTransactionId || randomUUID(),
            transferState: (responseData.transferState as 'RESERVED' | 'RECEIVED' | 'COMMITTED' | 'ABORTED') || 'RESERVED',
            ...(responseData.completedTimestamp && { completedTimestamp: responseData.completedTimestamp }),
            ...(responseData.fulfilment && { fulfilment: responseData.fulfilment }),
        };

        this.logger.info(`Funds reserved successfully`, {
            accountId: this.accountId,
            homeTransactionId: transferResponse.homeTransactionId,
            transferState: transferResponse.transferState,
        });

        return transferResponse;
    }
}

