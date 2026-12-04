import { BoardsPanel } from '@/components/settings/BoardsPanel'
import { DetailsPanel, TagsPanel } from '@/components/settings/TagsDetailsPanel'
import { VendorsPanel } from '@/components/settings/VendorsPanel'

export default function PipelinesTab({ sub }: { sub: string }) {
  return sub === 'boards' ? <BoardsPanel /> : sub === 'tags' ? <TagsPanel /> : sub === 'details' ? <DetailsPanel /> : <VendorsPanel />
}
