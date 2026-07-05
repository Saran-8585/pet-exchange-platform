const nodemailer = require('nodemailer');
const { getTransporter } = require('../config/email');
const logger = require('./logger');

const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"PetExchange" <noreply@petexchange.com>',
      to,
      subject,
      html
    });

    if (process.env.NODE_ENV === 'development') {
      logger.info(`Email sent: ${subject} to ${to}`);
      logger.info(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }

    return info;
  } catch (error) {
    logger.error(`Failed to send email: ${error.message}`);
    throw error;
  }
};

module.exports = sendEmail;
