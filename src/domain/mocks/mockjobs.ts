import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from "@/infrastructure/firebase/config";
import { Job, JobType, JobStatus } from "../../domain/entities/Job";

export async function getMockJobs(): Promise<Job[]> {
  try {
    const jobsQuery = query(collection(db, 'jobs'), where('status', '==', JobStatus.ACTIVE));
    const querySnapshot = await getDocs(jobsQuery);
    return querySnapshot.docs.map((doc) => convertToJob(doc));
  } catch (error) {
    console.error('Error fetching active jobs:', error);
    return [];
  }
}

// Convert Firestore data to Job interface
const convertToJob = (doc: any): Job => {
  const data = doc.data();
  return {
  id: doc.id,
  title: data.title || '',
  description: data.description || '',
  recruiterId: data.recruiterId || '',
  status: data.status || JobStatus.DRAFT,
  jobType: data.jobType || 'full_time',
  visibility: data.visibility || 'public',
  location: data.location || {},
  responsibilities: data.responsibilities || [],
  requirements: data.requirements || [],
  skills: data.skills || [],
  salary: data.salary || undefined,
  salaryType: data.salaryType || undefined,
  duration: data.duration || undefined,
  applicationDeadline: data.applicationDeadline
    ? data.applicationDeadline instanceof Date
      ? data.applicationDeadline
      : data.applicationDeadline.toDate()
    : undefined,
  createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
  updatedAt: data.updatedAt ? data.updatedAt.toDate() : new Date(),
  postedAt: data.postedAt ? data.postedAt.toDate() : new Date(),
  employmentBenefits: data.employmentBenefits || [],
  externalLink: data.externalLink || undefined,
  media: data.media || [],
  tags: data.tags || [],
  searchKeywords: data.searchKeywords || [],
  recruiterContact: data.recruiterContact || {},
  showRecruiterContact: data.showRecruiterContact || false,
  applications: [],

};
};

// Fetch active jobs from Firestore
export const getActiveJobs = async (): Promise<Job[]> => {
  try {
    const jobsQuery = query(collection(db, 'jobs'), where('status', '==', JobStatus.ACTIVE));
    const querySnapshot = await getDocs(jobsQuery);
    return querySnapshot.docs.map((doc) => convertToJob(doc));
  } catch (error) {
    console.error('Error fetching active jobs:', error);
    return [];
  }
};

// Placeholder for future recommendation logic
export const getRecommendedJobs = async (userId?: string): Promise<Job[]> => {
  // For now, return active jobs (can be extended with recommendation logic later)
  return (await getActiveJobs()).slice(0,3);
};
