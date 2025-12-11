'use client';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import IssueHeading from '../issueHeading';
import IssueDetails from './issueDetails';
import EditIssuePage from './issueEdit';

const IssueDetailsPage = () => {
  const params = useParams();
  const searchParams = useSearchParams();
  const { id } = params;

  // read ?edit=true from URL
  const initialEdit = searchParams.get('edit') === 'true';

  const [isEditing, setIsEditing] = useState(initialEdit);

  useEffect(() => {
    setIsEditing(initialEdit);
  }, [initialEdit]);

  return (
    <>
      <IssueHeading />
      {isEditing ? <EditIssuePage id={id} /> : <IssueDetails id={id} />}
    </>
  );
};

export default IssueDetailsPage;
