interface DrawingImageProps {
  drawing: string | null;
  alt: string;
}

export function DrawingImage({ drawing, alt }: DrawingImageProps) {
  if (!drawing) return <span className="no-drawing">그림 없음</span>;

  return <img src={`data:image/png;base64,${drawing}`} alt={alt} />;
}
