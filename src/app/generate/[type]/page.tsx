import { notFound } from 'next/navigation';
import type { AssetType } from '@prisma/client';
import GenerateForm from '@/components/GenerateForm';
import Card from '@/components/ui/Card';
import PageHeading from '@/components/ui/PageHeading';

const VALID_TYPES: Record<string, AssetType> = {
  text: 'TEXT',
  image: 'IMAGE',
  video: 'VIDEO',
};

interface GeneratePageProps {
  params: { type: string };
}

export default function GeneratePage({ params }: GeneratePageProps) {
  const assetType = VALID_TYPES[params.type];
  if (!assetType) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeading>Generate {params.type.charAt(0).toUpperCase() + params.type.slice(1)}</PageHeading>
      <Card>
        <GenerateForm type={assetType} />
      </Card>
    </div>
  );
}
