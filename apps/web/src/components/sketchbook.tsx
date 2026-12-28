import type { ReactNode } from 'react';

const PAPER_STRIP_COUNT = 12;

export interface FlippingPage {
  id: string;
  content: ReactNode;
}

interface SketchbookProps {
  children: ReactNode;
  flippingPage?: FlippingPage | null;
}

export function Sketchbook({ children, flippingPage }: SketchbookProps) {
  return (
    <div className="board-area">
      <div className="sketchbook">
        <div className="rings" aria-hidden="true" />
        <div className="board">{children}</div>
        {flippingPage && (
          <div
            key={flippingPage.id}
            className="flipping-page"
            aria-hidden="true"
          >
            <PaperStrip index={0} content={flippingPage.content} />
          </div>
        )}
      </div>
    </div>
  );
}

interface PaperStripProps {
  index: number;
  content: ReactNode;
}

function PaperStrip({ index, content }: PaperStripProps) {
  return (
    <div className="paper-strip" style={{ '--index': index }}>
      <div className="paper-front">
        <div className="paper-content">
          <div className="board">{content}</div>
        </div>
      </div>
      <div className="paper-back" />
      {index < PAPER_STRIP_COUNT - 1 && (
        <PaperStrip index={index + 1} content={content} />
      )}
    </div>
  );
}
