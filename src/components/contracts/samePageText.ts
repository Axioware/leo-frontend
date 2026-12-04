import { samePages } from '@/components/contracts/pagesData'

export const samePageText = (i: number): string[] => samePages[i % samePages.length]
