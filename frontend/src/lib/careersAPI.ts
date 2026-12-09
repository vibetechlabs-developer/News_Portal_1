// API endpoints and helper functions for careers
import axios from '@/lib/axios';
import type { AuthUser } from '@/lib/api';

export interface JobPosting {
  id: number;
  title: string;
  description: string;
  requirements: string;
  responsibilities: string;
  salary_range_min: number | null;
  salary_range_max: number | null;
  location: string;
  job_type: string;
  category: string;
  status: string;
  posted_by: AuthUser | null;
  created_at: string;
  updated_at: string;
  deadline: string | null;
  is_open: boolean;
  application_count: number;
}

export interface JobApplication {
  id: number;
  job_posting: number;
  job_posting_title?: string;
  user: number;
  user_name?: string;
  email: string;
  phone: string;
  full_name: string;
  father_name?: string;
  joining_date?: string | null;
  years_of_experience: number;
  cover_letter: string;
  skills: string;
  resume: string;
  resume_url?: string;
  aadhar_card?: string;
  aadhar_card_url?: string;
  pan_card?: string;
  pan_card_url?: string;
  police_verification?: string;
  police_verification_url?: string;
  photo?: string;
  photo_url?: string;
  portfolio_url: string | null;
  linkedin_url: string | null;
  status: string;
  applied_at: string;
  updated_at: string;
  admin_notes: string | null;
  review?: ApplicationReview;
}

export interface ApplicationReview {
  id: number;
  application: number;
  reviewed_by: AuthUser | null;
  rating: number;
  feedback: string;
  reviewed_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  notification_type: string;
  title: string;
  message: string;
  related_object_type: string | null;
  related_object_id: number | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

// Job Postings
export const careersAPI = {
  // Jobs
  getJobPostings: (params?: Record<string, string | number | boolean>) => axios.get('/careers/job-postings/', { params }),
  getOpenPositions: () => axios.get('/careers/job-postings/open_positions/'),
  getJobById: (id: number) => axios.get(`/careers/job-postings/${id}/`),
  createJob: (data: Partial<JobPosting>) => axios.post('/careers/job-postings/', data),
  updateJob: (id: number, data: Partial<JobPosting>) => axios.patch(`/careers/job-postings/${id}/`, data),
  deleteJob: (id: number) => axios.delete(`/careers/job-postings/${id}/`),
  getJobApplications: (jobId: number) => axios.get(`/careers/job-postings/${jobId}/applications/`),
  getJobStatistics: (jobId: number) => axios.get(`/careers/job-postings/${jobId}/statistics/`),

  // Applications
  getApplications: (params?: Record<string, string | number | boolean>) => axios.get('/careers/applications/', { params }),
  getApplicationById: (id: number) => axios.get(`/careers/applications/${id}/`),
  submitApplication: (data: Record<string, string | number | Blob | null | undefined>) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value != null) {
        formData.append(key, value instanceof Blob ? value : String(value));
      }
    });
    return axios.post('/careers/applications/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  updateApplication: (id: number, data: Partial<JobApplication>) => axios.patch(`/careers/applications/${id}/`, data),
  deleteApplication: (id: number) => axios.delete(`/careers/applications/${id}/`),
  getAllApplications: (params?: Record<string, string | number | boolean>) => axios.get('/careers/applications/all_applications/', { params }),
  changeApplicationStatus: (id: number, status: string, extraData?: { joining_date?: string; father_name?: string; admin_notes?: string }) =>
    axios.post(`/careers/applications/${id}/change_status/`, { status, ...extraData }),
  downloadResume: (id: number) => axios.get(`/careers/applications/${id}/download_resume/`),

  // Reviews
  getReviews: (params?: Record<string, string | number | boolean>) => axios.get('/careers/reviews/', { params }),
  getReviewById: (id: number) => axios.get(`/careers/reviews/${id}/`),
  createReview: (data: Partial<ApplicationReview>) => axios.post('/careers/reviews/', data),
  updateReview: (id: number, data: Partial<ApplicationReview>) => axios.patch(`/careers/reviews/${id}/`, data),
  deleteReview: (id: number) => axios.delete(`/careers/reviews/${id}/`),
  getReviewsByRating: (rating: number) => axios.get(`/careers/reviews/by_rating/?rating=${rating}`),

  // Notifications
  getNotifications: (params?: { unread_only?: boolean }) => {
    const queryParams = params?.unread_only ? { unread_only: 'true' } : {};
    return axios.get('/careers/notifications/', { params: queryParams });
  },
  getNotificationById: (id: number) => axios.get(`/careers/notifications/${id}/`),
  markNotificationRead: (id: number) => axios.post(`/careers/notifications/${id}/mark_read/`),
  markAllNotificationsRead: () => axios.post('/careers/notifications/mark_all_read/'),
  getUnreadCount: () => axios.get('/careers/notifications/unread_count/'),
};
