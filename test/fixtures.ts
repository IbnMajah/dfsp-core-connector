import { TCBSUpdateSendMoneyRequest, TQuoteRequest, TtransferPatchNotificationRequest, TtransferRequest } from "@mojaloop/core-connector-lib";

export const quoteRequestDTO = (IdValue: string): TQuoteRequest => ({
  amount: '100',
  amountType: 'SEND',
  currency: 'GMD',
  from: {
      idType: 'MSISDN',
      idValue: '978034884',
  },
  initiator: 'PAYER',
  initiatorType: 'CONSUMER',
  quoteId: crypto.randomUUID(),
  to: {
      idType: 'MSISDN',
      idValue: '56733123450',
  },
  transactionId: crypto.randomUUID(),
  transactionType: 'TRANSFER',
});

export const reserveTransferDTO = (amount: string): TtransferRequest => ({
  transferId: crypto.randomUUID(),
  amount: amount,
  amountType: 'SEND',
  currency: 'GMD',
  from: {
      idType: 'MSISDN',
      idValue: '777123456',
  },
  to: {
      idType: 'MSISDN',
      idValue: '56733123450',
  },
  ilpPacket: {
      data: {
          amount: {
              amount: '400',
              currency: 'GMD',
          },
          payee: {
              partyIdInfo: {
                  partyIdType: 'MSISDN',
                  partyIdentifier: '56733123450',
                  fspId: 'mtnuganda',
              },
              merchantClassificationCode: '1234',
              name: 'Payee Name',
              personalInfo: {
                  complexName: {
                      firstName: 'PayeeFirstName',
                      lastName: 'PayeeLastName',
                  },
                  dateOfBirth: '2001-08-21',
              },
              supportedCurrencies: ['GMD'],
          },
          payer: {
              partyIdInfo: {
                  partyIdType: 'MSISDN',
                  partyIdentifier: '0882997445',
                  fspId: 'tnmmalawi',
              },
              merchantClassificationCode: '1234',
              name: 'Payee Name',
              personalInfo: {
                  complexName: {
                      firstName: 'PayeeFirstName',
                      lastName: 'PayeeLastName',
                  },
                  dateOfBirth: '2001-08-21',
              },
              supportedCurrencies: ['GMD'],
          },
          quoteId: '2d93d09c-aa9f-411a-ba48-b315dd04d5d8',
          transactionId: '25394f6a-aa14-46a2-b28a-35140e842f7d',
          transactionType: {
              initiator: 'PAYER',
              initiatorType: 'CONSUMER',
              scenario: 'TRANSFER',
              subScenario: 'LOCALLY_DEFINED_SUBSCENARIO',
          },
      },
  },
  transactionType: 'TRANSFER',
  quote: {
      expiration: '2024-10-15T13:17:57.742Z',
      payeeFspCommissionAmount: '0',
      payeeFspCommissionAmountCurrency: 'GMD',
      payeeFspFeeAmount: '0',
      payeeFspFeeAmountCurrency: 'GMD',
      payeeReceiveAmount: '400',
      payeeReceiveAmountCurrency: 'GMD',
      quoteId: '1d0a1eae-02de-4bdb-beb5-fb87f200fa4e',
      transactionId: '13b362e2-8a73-4e81-a6a1-88cb142cf027',
      transferAmount: '400',
      transferAmountCurrency: 'GMD',
  },
  note: 'Transfer Quote Request',
});

export const transferNotificationDTO = (amount: string) => ({
  currentState: 'COMPLETED',
  direction: 'INBOUND',
  finalNotification: {
      completedTimestamp: '2024-02-29T23:59:59.123Z',
      extensionList: [
          {
              key: 'string',
              value: 'string',
          },
      ],
      transferState: 'RECEIVED',
  },
  initiatedTimestamp: '2024-02-29T23:59:59.123Z',
  lastError: {
      httpStatusCode: 0,
      mojaloopError: {
          errorInformation: {
              errorCode: '5100',
              errorDescription: 'string',
              extensionList: {
                  extension: [
                      {
                          key: 'string',
                          value: 'string',
                      },
                  ],
              },
          },
      },
  },
  transferId: crypto.randomUUID(),
  prepare: {
      body: {
          transferId: crypto.randomUUID(),
          payeeFsp: 'string',
          payerFsp: 'string',
          amount: {
              currency: 'GMD',
              amount: amount,
          },
          from: {
              idValue: '432423432',
              IdType: 'MSISDN',
          },
          to: {
              idValue: '432423432',
              IdType: 'MSISDN',
          },
          ilpPacket:
              'AYIBgQAAAAAAAASwNGxldmVsb25lLmRmc3AxLm1lci45T2RTOF81MDdqUUZERmZlakgyOVc4bXFmNEpLMHlGTFGCAUBQU0svMS4wCk5vbmNlOiB1SXlweUYzY3pYSXBFdzVVc05TYWh3CkVuY3J5cHRpb246IG5vbmUKUGF5bWVudC1JZDogMTMyMzZhM2ItOGZhOC00MTYzLTg0NDctNGMzZWQzZGE5OGE3CgpDb250ZW50LUxlbmd0aDogMTM1CkNvbnRlbnQtVHlwZTogYXBwbGljYXRpb24vanNvbgpTZW5kZXItSWRlbnRpZmllcjogOTI4MDYzOTEKCiJ7XCJmZWVcIjowLFwidHJhbnNmZXJDb2RlXCI6XCJpbnZvaWNlXCIsXCJkZWJpdE5hbWVcIjpcImFsaWNlIGNvb3BlclwiLFwiY3JlZGl0TmFtZVwiOlwibWVyIGNoYW50XCIsXCJkZWJpdElkZW50aWZpZXJcIjpcIjkyODA2MzkxXCJ9IgA',
          condition: 'Kx2vFZ7sLq9h_Ya1m4RDtGJ8cN0wHpUEB5Sgz3jQI9C',
          expiration: '2016-05-24T08:38:08.699-04:00',
          extensionList: {
              extension: [
                  {
                      key: 'string',
                      value: 'string',
                  },
              ],
          },
          note: 'testing',
      },
      headers: {},
  },
});

export const confirmSendMoneyDTO = (): TCBSUpdateSendMoneyRequest => ({
  "acceptQuote": true,
  "homeTransactionId": "HTX123456789"
});