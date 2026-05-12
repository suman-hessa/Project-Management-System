import nodemailer from "nodemailer"
import dotenv from 'dotenv'
import Mailgen from 'mailgen'

dotenv.config({
    path: './.env'
})

const sendEmail = async (options)=>{
    var mailGenerator = new Mailgen({
    theme: 'default',
    product: {
        name: "Suman's Backend Server",
        link: "sumandev@gmail.com"
    }
})

    const emailHtmlContent = mailGenerator.generate(options.mailgenContent);
    const emailTextContent = mailGenerator.generatePlaintext(options.mailgenContent);

    const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST,
    port: process.env.MAILTRAP_PORT,
    secure: false,
    auth: {
        user: process.env.MAILTRAP_USERNAME,
        pass: process.env.MAILTRAP_PASSWORD
    }
})
    const mail = {
        from: '"sumo@gmail.com" <sumo@gmail.com>',
        to: options?.email,
        subject: options.subject,
        text: emailTextContent,
        html: emailHtmlContent
       }
    
    try {
        await transporter.sendMail(mail);
    } catch (error) {
        console.log("email error, ", error);
    }

}


const emailVerificationMailgenContent = (username, emailVerificationUrl) =>{
     return {
    body: {
        name: username,
        intro: 'Welcome to Project Management System! We\'re very excited to have you on board.',
        action: {
            instructions: 'To get your email verified, please click here:',
            button: {
                color: '#0b6cebff', // Optional action button color
                text: 'Verify your email',
                link: emailVerificationUrl
            }
        },
        outro: 'Need help, or have questions? Just reply to this email, we\'d love to help.'
    }
};
}

const passwordResetMailgenContent = (username, passwordResetUrl) =>{
    return {
        body: {
        name: username,
        intro: 'Welcome to Project Management System! We got your request to reset your password',
        action: {
            instructions: 'To reset your password, please click here:',
            button: {
                color: '#0b6cebff', // Optional action button color
                text: 'Reset Password',
                link: passwordResetUrl
            }
        },
        outro: 'You can ignore this email, if your don\'t want to reset your password'
    }
    }
  }

export {sendEmail, emailVerificationMailgenContent, passwordResetMailgenContent};