import type { MapCoordinates } from "@/lib/mapDefaults";

export type ListingStatusTone = "yellow" | "green";

export type ListingStatus = {
  label: string;
  tone: ListingStatusTone;
};

export type ListingAddress = {
  city: string;
  street: string;
  building: string;
  district: string;
};

export type ListingOwner = {
  name: string;
  avatarUrl?: string;
};

export type Listing = {
  id?: string;
  image: string;
  title: string;
  description: string;
  favorite?: boolean;
  gallery: string[];
  leftStatus: ListingStatus;
  rightStatus: ListingStatus;
  fullDescription: string;
  dealType: string;
  publishedAt: string;
  owner: ListingOwner;
  address: ListingAddress;
  coordinates?: MapCoordinates;
};
