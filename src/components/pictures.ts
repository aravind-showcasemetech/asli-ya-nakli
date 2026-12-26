import type { StaticImageData } from "next/image";
import type { Choice } from "@/lib/types";
import family from "@/images/family.webp";
import job from "@/images/job.webp";
import kyc from "@/images/kyc.webp";
import mystery from "@/images/mystery.webp";
import parcel from "@/images/parcel.webp";
import police from "@/images/police.webp";
import prize from "@/images/prize.webp";

export const familyPicture = family;

/** Each picture shows the catch: a padlock, a kitchen stool, a fishing hook. */
export const CALL_PICTURE: Record<Choice, StaticImageData> = { mystery, kyc, police, parcel, job, prize };
