import FileViewerClient from "./FileViewerClient";

export default async function FilePage({ params }: { params: { fileID: string } }) {
  const { fileID } = await params; 

  return (
    <div style={{ padding: "2rem" }}>
      <FileViewerClient fileID={fileID} />
    </div>
  );
}
