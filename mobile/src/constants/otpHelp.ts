/**
 * Help text shown under the OTP boxes when someone cannot find their code, in English, Hindi and Marathi.
 * Kept as data so the screen stays small and the wording can be edited in one place.
 */
export interface OtpHelpLanguage {
  language: string;
  intro: string;
  steps: string;
  tip?: string;
}

export const OTP_HELP: Record<'whatsapp' | 'email', OtpHelpLanguage[]> = {
  whatsapp: [
    {
      language: "English",
      intro: "Didn't receive OTP on WhatsApp?\nPlease check the following:",
      steps: "1. Make sure WhatsApp is installed and active.\n2. Check if the number you entered is correct.\n3. Check your WhatsApp messages from Shrota.\n4. Wait a few seconds - the message may be delayed.\n5. Try \"Resend OTP\" if you don't receive it.",
    },
    {
      language: "हिंदी",
      intro: "WhatsApp पर OTP नहीं मिला?\nकृपया निम्नलिखित जांचें:",
      steps: "1. सुनिश्चित करें कि WhatsApp इंस्टॉल और एक्टिव है।\n2. जांचें कि आपने सही नंबर दर्ज किया है।\n3. Shrota से WhatsApp संदेश जांचें।\n4. कुछ सेकंड इंतज़ार करें।\n5. \"Resend OTP\" दबाएं अगर मैसेज नहीं आए।",
    },
    {
      language: "मराठी",
      intro: "WhatsApp वर OTP आला नाही?\nकृपया खालील तपासा:",
      steps: "1. WhatsApp इन्स्टॉल आणि अॅक्टिव्ह आहे का ते तपासा.\n2. तुम्ही योग्य नंबर टाकला आहे का ते तपासा.\n3. Shrota कडून WhatsApp संदेश तपासा.\n4. काही सेकंद प्रतीक्षा करा.\n5. संदेश आला नाही तर \"Resend OTP\" दाबा.",
    },
  ],
  email: [
    {
      language: "English",
      intro: "Didn't receive OTP in Inbox?\nPlease check your Spam / Junk / Promotions folder.",
      steps: "Steps:\n1. Open your Email app or website.\n2. Go to Spam / Junk / Promotions.\n3. Find the email with subject \"Shrota Verification Code\".\n4. Open it and copy the OTP.\n5. Enter the OTP in the app to continue.",
      tip: "Tip: Mark the email as \"Not Spam\" to receive future emails in Inbox.",
    },
    {
      language: "हिंदी",
      intro: "इनबॉक्स में OTP नहीं मिला?\nकृपया Spam / Junk / Promotions फोल्डर जांचें।",
      steps: "कदम:\n1. अपना ईमेल खोलें।\n2. Spam / Junk / Promotions फोल्डर में जाएँ।\n3. \"Shrota Verification Code\" विषय वाला मेल ढूंढें।\n4. OTP कॉपी करें।\n5. ऐप में OTP डालकर आगे बढ़ें।",
      tip: "सलाह: मेल को \"Not Spam\" मार्क करें ताकि आगे मेल इनबॉक्स में आए।",
    },
    {
      language: "मराठी",
      intro: "इनबॉक्समध्ये OTP दिसत नाही?\nकृपया Spam / Junk / Promotions फोल्डर तपासा.",
      steps: "स्टेप्स:\n1. तुमचे ईमेल उघडा.\n2. Spam / Junk / Promotions मध्ये जा.\n3. \"Shrota Verification Code\" असा विषय असलेला मेल शोधा.\n4. OTP कॉपी करा.\n5. अॅपमध्ये OTP टाकून पुढे जा.",
      tip: "टीप: मेलला \"Not Spam\" करा म्हणजे पुढील मेल इनबॉक्समध्ये मिळतील.",
    },
  ],
};
