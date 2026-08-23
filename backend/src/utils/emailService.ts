import axios from 'axios';

export const sendReceiptEmail = async (toEmail: string, memberName: string, amount: number, utr: string, type: 'Deposit' | 'Withdrawal') => {
  if (!process.env.BREVO_API_KEY || !process.env.FROM_EMAIL) {
    console.warn('BREVO_API_KEY or FROM_EMAIL is not set. Skipping actual email send.');
    console.log(`[STUB] Email would be sent to ${toEmail} for ${type} of ₹${amount} (UTR: ${utr})`);
    return true; // Return true as if it succeeded so flow continues
  }

  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: {
          name: 'Shree Sadhguru DDS',
          email: process.env.FROM_EMAIL,
        },
        to: [{ email: toEmail, name: memberName }],
        subject: `Shree Sadhguru DDS - ${type} Confirmation`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px; background-color: #f9f9f9;">
            <h2 style="color: #0ea5e9; text-align: center; border-bottom: 2px solid #0ea5e9; padding-bottom: 10px;">Shree Sadhguru Co-op Credit Society Ltd</h2>
            <div style="padding: 20px; background-color: #ffffff; border-radius: 8px;">
              <p style="font-size: 16px; color: #333;">Dear <strong>${memberName}</strong>,</p>
              <p style="font-size: 15px; color: #555; line-height: 1.5;">This is to confirm that your <strong>${type}</strong> of <strong style="color: #10b981;">₹${amount}</strong> has been processed successfully.</p>
              <p style="font-size: 14px; color: #666; background: #f3f4f6; padding: 10px; border-radius: 5px;"><strong>Transaction Reference (UTR):</strong> ${utr}</p>
              <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
              <p style="font-size: 16px; color: #333;">प्रिय <strong>${memberName}</strong>,</p>
              <p style="font-size: 15px; color: #555; line-height: 1.5;">यह पुष्टि करने के लिए है कि <strong style="color: #10b981;">₹${amount}</strong> की आपकी <strong>${type}</strong> सफलतापूर्वक संसाधित हो गई है।</p>
              <p style="font-size: 14px; color: #666; background: #f3f4f6; padding: 10px; border-radius: 5px;"><strong>लेनदेन संदर्भ (UTR):</strong> ${utr}</p>
              <br/>
              <p style="font-size: 14px; color: #888; text-align: center;">Thank you, <br/> <strong>Shree Sadhguru Admin</strong></p>
            </div>
          </div>
        `
      },
      {
        headers: {
          'accept': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
      }
    );
    console.log(`Email sent successfully to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Failed to send email via Brevo:', error);
    return false;
  }
};

export const sendWithdrawalApprovalEmail = async (toEmail: string, memberName: string, amount: number, expectedDate: string, details: string) => {
  if (!process.env.BREVO_API_KEY || !process.env.FROM_EMAIL) {
    console.warn('BREVO_API_KEY or FROM_EMAIL is not set. Skipping actual email send.');
    console.log(`[STUB] Withdrawal Approval Email would be sent to ${toEmail} for ₹${amount} on ${expectedDate}`);
    return true; 
  }

  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: {
          name: 'Shree Sadhguru DDS',
          email: process.env.FROM_EMAIL,
        },
        to: [{ email: toEmail, name: memberName }],
        subject: `Shree Sadhguru DDS - Withdrawal Application Accepted`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 10px; background-color: #f9f9f9;">
            <h2 style="color: #0ea5e9; text-align: center; border-bottom: 2px solid #0ea5e9; padding-bottom: 10px;">Shree Sadhguru Co-op Credit Society Ltd</h2>
            <div style="padding: 20px; background-color: #ffffff; border-radius: 8px;">
              <p style="font-size: 16px; color: #333;">Dear <strong>${memberName}</strong>,</p>
              <p style="font-size: 15px; color: #555; line-height: 1.5;">Your application for withdrawal of <strong style="color: #f59e0b;">₹${amount}</strong> has been <strong style="color: #10b981;">ACCEPTED</strong>.</p>
              <p style="font-size: 14px; color: #666; background: #f3f4f6; padding: 10px; border-radius: 5px;">
                <strong>Expected Date of Payment:</strong> ${new Date(expectedDate).toDateString()}<br/>
                <strong>Details:</strong> ${details}
              </p>
              <p style="font-size: 14px; color: #eab308; font-weight: bold; text-align: center;">Our agent will contact you via a manual call for the payment update.</p>
              <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;" />
              <p style="font-size: 16px; color: #333;">प्रिय <strong>${memberName}</strong>,</p>
              <p style="font-size: 15px; color: #555; line-height: 1.5;">आपकी <strong style="color: #f59e0b;">₹${amount}</strong> की निकासी का आवेदन <strong style="color: #10b981;">स्वीकार</strong> कर लिया गया है।</p>
              <p style="font-size: 14px; color: #666; background: #f3f4f6; padding: 10px; border-radius: 5px;"><strong>भुगतान की अपेक्षित तिथि:</strong> ${new Date(expectedDate).toDateString()}</p>
              <p style="font-size: 14px; color: #eab308; font-weight: bold; text-align: center;">हमारा एजेंट भुगतान अपडेट के लिए आपसे संपर्क करेगा।</p>
              <br/>
              <p style="font-size: 14px; color: #888; text-align: center;">Thank you, <br/> <strong>Shree Sadhguru Admin</strong></p>
            </div>
          </div>
        `
      },
      {
        headers: {
          'accept': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
      }
    );
    return true;
  } catch (error) {
    console.error('Failed to send withdrawal approval email via Brevo:', error);
    return false;
  }
};
