export type AdminRole = 'super_admin' | 'editor';

export interface AdminUser {
  id: string;
  email: string;
  role: AdminRole;
}

export interface AdminSession {
  csrfToken: string;
  expiresAt: number;
  admin: AdminUser;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface Drama {
  _id: string;
  title: string;
  synopsis?: string;
  coverUrl?: string;
  featuredCoverUrl?: string;
  categoryIds: string[];
  tags: string[];
  language?: string;
  totalEpisodes?: number;
  status: 'draft' | 'published' | 'hidden';
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Episode {
  _id: string;
  dramaId: string;
  episodeNumber: number;
  title?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  isFree: boolean;
  status: 'processing' | 'ready' | 'hidden';
  hlsPath?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdminRecordInput {
  title?: string;
  synopsis?: string;
  coverUrl?: string;
  categoryIds?: string[];
  tags?: string[];
  language?: string;
  totalEpisodes?: number;
  status?: Drama['status'];
  dramaId?: string;
  episodeNumber?: number;
  thumbnailUrl?: string;
  durationSeconds?: number;
  isFree?: boolean;
  name?: string;
  slug?: string;
  sortOrder?: number;
  isActive?: boolean;
}
