
export type TGamswitchNameEnquiryResponse = {
    responseCode: string;
    responseDescription: string;
    accountHolderName: string;
    availableBalance: number;
    phoneNumber: string;
    customerld: string;
}

export type TGamswitchQuoteResponse = {
    responseCode: string;
    responseDescription: string;
    quoteAmount: number;
    quoteCurrency: string;
    quoteId: string;
    quoteTimestamp: string;
    quoteStatus: string;
}

export type TGamswitchTransferCommitResponse = {
    completedTimestamp?: string;
    fulfilment?: string;
    homeTransactionId: string;
    transferState?: string;
}

export type TGamswitchTransferRequest = {
    fromAccount: string;
    toAccount: string;
    narration: string;
    amount: string;
    uniqueReferenceNumber: string;
}

export type TGamswitchTransferResponse = {
    responseCode: string;
    responseDescription: string;
}