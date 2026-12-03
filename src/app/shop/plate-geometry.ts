import type { GlassPlateId } from "@/domain/products";

export type GlassPlateGeometry = Readonly<{
  outline: string;
  imageWidth: number;
  rotation: number;
  stretch?: readonly [number, number];
  rise?: number;
  impactRadius: readonly [number, number];
  rays: readonly number[];
}>;

// Sampled from the ornate plate's alpha contour in the square stage viewBox.
const ornateOutline = [
  "99.2,50 98,56.3 94.2,61.9 90.5,66.8 89.3,72.7 86.7,78.1 81.5,81.5 78.5,87.1",
  "73.1,90 67.2,91.6 62,94.8 55.8,94.2 50,96.4 43.7,98.2 38,94.6 31.6,94.3",
  "25.4,92.6 21,87.8 14.8,85.2 10.3,80.4 8.3,74.1 4.9,68.7 3.8,62.4 0,56.6",
  "0,50 0.4,43.5 4.8,37.9 8.6,32.9 9.1,26.4 11.8,20.7 16.8,16.8 22.2,13.8",
  "25.8,8.1 32.8,8.4 38,5.4 43.9,3.8 50,3.2 56.3,1.8 61.8,6.1 66.6,9.9",
  "73.2,9.8 77.9,13.7 80.8,19.2 85.5,22.7 90.4,26.7 91.9,32.6 92.9,38.5 97.6,43.7",
].join(" ");

// The outline coordinates follow the visible alpha contour of each plate WebP.
const scallopOutline = [
  "100,50 98.6,56.4 95,62.1 89.7,66.5 90.2,73.2 88.9,79.8 85.1,85.1 79.7,88.7",
  "73.1,90 66.3,89.4 61.6,93.5 56.2,97 50,98.2 43.7,97.6 38,94.6 33.4,90.1",
  "27.1,89.7 20.2,88.9 14.5,85.5 10.3,80.4 8.6,73.9 9.2,66.9 4.8,62.1 0.8,56.5",
  "0,50 0.6,43.5 4.2,37.7 9.3,33.2 9.5,26.6 11.1,20.2 15.1,15.1 20.5,11.6",
  "27.2,10.5 33.8,10.8 38.3,6.3 43.8,3 50,1.8 56.2,3.2 61.7,6.3 66.1,11",
  "72.7,10.7 79.3,11.8 84.8,15.2 88.6,20.4 90.2,26.8 89.7,33.5 94.8,38 98.6,43.6",
].join(" ");

const ovalOutline = [
  "84.6,50 84.9,54.6 84.4,59.2 83.3,63.8 81.5,68.2 79.5,72.6 77.2,77.2 74.5,81.9",
  "70.9,86.2 66.9,90.8 62,94.8 56.2,97.4 50,98 43.8,97.2 37.9,95 32.8,91.6",
  "28.6,87.1 25.3,82.2 22.4,77.6 20,73 18.1,68.4 16.4,63.9 15.4,59.3 14.9,54.6",
  "14.8,50 15.3,45.4 16,40.9 16.7,36.2 18.1,31.6 19.7,26.7 22.1,22.1 25,17.5",
  "28.6,12.9 32.7,8.2 37.8,4.6 43.7,2.2 50,0.8 56.3,2.4 62.1,4.8 67.1,8.8",
  "71.3,13.1 74.8,17.6 77.7,22.3 80,27 81.7,31.7 82.9,36.4 83.8,40.9 84.3,45.5",
].join(" ");

export const plateGeometry = {
  "glass-scallop": {
    outline: scallopOutline,
    imageWidth: 149.3,
    rotation: -5,
    impactRadius: [37, 37],
    rays: [-109, -78, -43, -13, 17, 47, 86, 116, 145, 177, 208, 235],
  },
  "glass-ornate": {
    outline: ornateOutline,
    imageWidth: 149.3,
    rotation: 0,
    impactRadius: [37, 37],
    rays: [-105, -78, -55, -29, -7, 24, 55, 87, 116, 144, 171, 209, 234],
  },
  "glass-oval": {
    outline: ovalOutline,
    imageWidth: 72.3,
    rotation: 22,
    stretch: [1.13, 1.08],
    rise: 3,
    impactRadius: [28, 40],
    rays: [-120, -95, -69, -40, 4, 33, 65, 89, 113, 141, 181, 214],
  },
} as const satisfies Record<GlassPlateId, GlassPlateGeometry>;
