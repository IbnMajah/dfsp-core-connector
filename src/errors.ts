import { BasicError } from '@mojaloop/core-connector-lib';

export class ConnectorError extends BasicError {
    static cbsConfigUndefined(message: string, mlCode: string, httpCode: number) {
        return new ConnectorError(message, { mlCode, httpCode });
    }

    static partyNotFound(message: string, mlCode: string = '3204', httpCode: number = 404) {
        return new ConnectorError(message, { mlCode, httpCode });
    }

    static cbsResponseError(message: string, mlCode: string = '3200', httpCode: number = 500) {
        return new ConnectorError(message, { mlCode, httpCode });
    }

    static cbsUnsuccessfulResponse(message: string, mlCode: string = '3200', httpCode: number = 500) {
        return new ConnectorError(message, { mlCode, httpCode });
    }
}
