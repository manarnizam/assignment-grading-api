import { NotificationJob } from '../types';

interface EmailData {
  to: string;
  submissionId: string;
  assignmentTitle: string;
  grade: number;
  feedback?: string;
}

export const sendNotificationEmail = async (data: EmailData): Promise<void> => {
  const { to, submissionId, assignmentTitle, grade, feedback } = data;
  
  const emailContent = `
    Dear Student,
    
    Your submission for assignment "${assignmentTitle}" has been graded.
    
    Submission ID: ${submissionId}
    Grade: ${grade}/100
    
    ${feedback ? `Feedback: ${feedback}` : ''}
    
    Best regards,
    Assignment Grading System
  `;
  
  console.log('=== EMAIL NOTIFICATION ===');
  console.log(`To: ${to}`);
  console.log(`Subject: Your assignment "${assignmentTitle}" has been graded`);
  console.log('Content:');
  console.log(emailContent);
  console.log('==========================');
  
  await new Promise(resolve => setTimeout(resolve, 1000));
}; 