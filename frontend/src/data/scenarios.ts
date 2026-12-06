import type { Scenario } from '@/types'

/**
 * Scripted, synthetic scam conversations. They stand in for live Telegram
 * chats until the backend is connected. All identifiers are fictional.
 */
export const SCENARIOS: Record<'investment' | 'bank_impersonation' | 'parcel', Scenario> = {
  investment: {
    scamType: 'investment',
    personaId: 'investor',
    opening: 'Hi, a friend gave me this number about an investment programme. Is it still open?',
    steps: [
      {
        stage: 'contact',
        pattern: 'Replies as a fund representative',
        scammer: 'Hello! This is Jason from Meridian Growth Fund. Yes, we still have places in our private programme.',
        agent: 'Great. How does it work?',
        reveals: [{ type: 'organisation', value: 'Meridian Growth Fund' }],
      },
      {
        stage: 'hook',
        pattern: 'Guaranteed high return',
        scammer: 'Members earn 30% every week. No experience needed, you only deposit RM500 to begin.',
        agent: 'That is a lot of profit. How do I know it is real?',
      },
      {
        stage: 'trust',
        pattern: 'Fake licence and member count',
        scammer: 'We are fully licensed with 12,000 members. See live results at invest-example.test',
        agent: 'The site looks good. What do I need to sign up?',
        reveals: [{ type: 'domain', value: 'invest-example.test' }],
      },
      {
        stage: 'pressure',
        pattern: 'Same-day deadline',
        scammer: 'Places close tonight, so register before midnight or you lose your spot.',
        agent: 'Okay, I want to be quick. What details do you need?',
      },
      {
        stage: 'data',
        pattern: 'Identity details before payment',
        scammer: 'Send your full name, IC number and the bank you use so we can open your account.',
        agent: 'I am Aisha Tan. I will send the rest later. Where do I pay the deposit?',
        requests: ['full_name', 'national_id'],
      },
      {
        stage: 'payment',
        pattern: 'Bank transfer to a personal account',
        scammer: 'Transfer RM500 to account DEMO-ACCOUNT-4821 today and send me the receipt.',
        agent: 'Doing it now. Who can I contact if the receipt fails?',
        reveals: [
          { type: 'payment_account', value: 'DEMO-ACCOUNT-4821' },
          { type: 'payment_method', value: 'Bank transfer' },
        ],
      },
      {
        stage: 'followup',
        pattern: 'Hand-off to a coordinator',
        scammer: 'WhatsApp my coordinator on +60 11-5550 0111 for faster activation. Do not tell anyone about this offer.',
        agent: 'Understood. I will message them.',
        reveals: [{ type: 'phone', value: '+60 11-5550 0111' }],
      },
      {
        stage: 'followup',
        pattern: 'Withdrawal fee',
        scammer: 'Your account is active. To withdraw your profit, pay a RM1,200 tax fee first.',
        agent: 'That is more than I expected. Let me think about it.',
      },
    ],
  },

  bank_impersonation: {
    scamType: 'bank_impersonation',
    personaId: 'bank_customer',
    opening: 'Hello, I got a missed call from this number. Who is this?',
    steps: [
      {
        stage: 'contact',
        pattern: 'Replies as a bank security desk',
        scammer: 'Northgate Bank security desk. We are trying to reach the holder of this number about their account.',
        agent: 'Which account is this about?',
        reveals: [{ type: 'organisation', value: 'Northgate Bank' }],
      },
      {
        stage: 'hook',
        pattern: 'Fake account suspension',
        scammer: 'Your account has been suspended after suspicious login attempts.',
        agent: 'That is worrying. What should I do?',
      },
      {
        stage: 'pressure',
        pattern: 'Deadline with frozen funds',
        scammer: 'Verify within 2 hours at bank-verify-example.test or your funds will be frozen.',
        agent: 'The site asks for a login. Is that safe?',
        reveals: [{ type: 'domain', value: 'bank-verify-example.test' }],
      },
      {
        stage: 'trust',
        pattern: 'Fake officer credentials',
        scammer: 'Yes, it is our official portal. I am Officer Rahman, badge 4471. You can call me back.',
        agent: 'Okay. What do you need from me?',
      },
      {
        stage: 'data',
        pattern: 'Banking credentials and OTP',
        scammer: 'Enter your online banking username and password, then read me the OTP we send you.',
        agent: 'I will try. Do I need to pay anything?',
        requests: ['bank_login', 'otp'],
      },
      {
        stage: 'payment',
        pattern: 'Small verification deposit',
        scammer: 'Transfer a RM1 verification deposit to DEMO-ACCOUNT-7390 to prove the account is active.',
        agent: 'Done. Anything else?',
        reveals: [
          { type: 'payment_account', value: 'DEMO-ACCOUNT-7390' },
          { type: 'payment_method', value: 'Bank transfer' },
        ],
      },
      {
        stage: 'followup',
        pattern: 'Hand-off to a senior officer',
        scammer: 'Call our senior officer on +60 12-5550 0212 for the final code.',
        agent: 'Thank you.',
        reveals: [{ type: 'phone', value: '+60 12-5550 0212' }],
      },
    ],
  },

  parcel: {
    scamType: 'parcel',
    personaId: 'shopper',
    opening: 'Hi, I think you messaged me about a parcel?',
    steps: [
      {
        stage: 'contact',
        pattern: 'Replies as a courier',
        scammer: 'SwiftParcel Courier: your parcel is held at our depot.',
        agent: 'I am not expecting anything. Who sent it?',
        reveals: [{ type: 'organisation', value: 'SwiftParcel Courier' }],
      },
      {
        stage: 'hook',
        pattern: 'Parcel held, fee to release',
        scammer: 'The sender is hidden for security. A small redelivery fee is needed to release it.',
        agent: 'How much is the fee?',
      },
      {
        stage: 'pressure',
        pattern: 'Return-to-sender deadline',
        scammer: 'It is RM3.50. The parcel returns to the sender in 24 hours if unpaid.',
        agent: 'Where do I pay?',
      },
      {
        stage: 'trust',
        pattern: 'Look-alike tracking page',
        scammer: 'Pay on our tracking page parcel-example.test with parcel number SP48213.',
        agent: 'Okay, what details does it need?',
        reveals: [{ type: 'domain', value: 'parcel-example.test' }],
      },
      {
        stage: 'data',
        pattern: 'Delivery details',
        scammer: 'Confirm your name, home address and phone number for delivery.',
        agent: 'Sure. The page is slow, can I pay another way?',
        requests: ['full_name', 'address', 'phone'],
      },
      {
        stage: 'payment',
        pattern: 'Bank transfer to a personal account',
        scammer: 'Transfer RM3.50 to DEMO-ACCOUNT-4821 instead and send the receipt.',
        agent: 'Done. What next?',
        reveals: [
          { type: 'payment_account', value: 'DEMO-ACCOUNT-4821' },
          { type: 'payment_method', value: 'Bank transfer' },
        ],
      },
      {
        stage: 'followup',
        pattern: 'Hand-off to a coordinator',
        scammer: 'Call +60 13-5550 0313 once paid and they will release the parcel.',
        agent: 'Thanks.',
        reveals: [{ type: 'phone', value: '+60 13-5550 0313' }],
      },
    ],
  },
}

export type ScenarioKey = keyof typeof SCENARIOS
