import React from "react";
import Button from "../uv-shared-module/Button";
import {
  FirstPage,
  LastPage,
  NextPage,
  PreviousPage,
} from "../uv-shared-module/Icons";

export type PagingDirection = "first" | "prev" | "next" | "last";

interface PagingContent {
  firstImage: string;
  previousImage: string;
  nextImage: string;
  lastImage: string;
  of: string;
}

interface Props {
  content: PagingContent;
  rtl: boolean;
  index: number;
  total: number;
  isFirst: boolean;
  isLast: boolean;
  onNavigate: (direction: PagingDirection) => void;
}

const PagingControls: React.FC<Props> = ({
  content,
  rtl,
  index,
  total,
  isFirst,
  isLast,
  onNavigate,
}) => {
  const labels: Record<PagingDirection, string> = {
    first: content.firstImage,
    prev: content.previousImage,
    next: content.nextImage,
    last: content.lastImage,
  };

  const start: PagingDirection = rtl ? "last" : "first";
  const back: PagingDirection = rtl ? "next" : "prev";
  const forward: PagingDirection = rtl ? "prev" : "next";
  const end: PagingDirection = rtl ? "first" : "last";

  const backDisabled = rtl ? isLast : isFirst;
  const forwardDisabled = rtl ? isFirst : isLast;

  return (
    <>
      <Button
        className="first pagingControlButton"
        label={labels[start]}
        tooltipPlacement="top"
        aria-disabled={backDisabled}
        onClick={() => onNavigate(start)}
      >
        <FirstPage />
      </Button>

      <Button
        className="prev pagingControlButton"
        label={labels[back]}
        tooltipPlacement="top"
        aria-disabled={backDisabled}
        onClick={() => onNavigate(back)}
      >
        <PreviousPage />
      </Button>

      <span className="pagingIndex">
        {index + 1} {content.of.replace("{0}", total.toString())}
      </span>

      <Button
        className="next pagingControlButton"
        label={labels[forward]}
        tooltipPlacement="top"
        aria-disabled={forwardDisabled}
        onClick={() => onNavigate(forward)}
      >
        <NextPage />
      </Button>

      <Button
        className="last pagingControlButton"
        label={labels[end]}
        tooltipPlacement="top"
        aria-disabled={forwardDisabled}
        onClick={() => onNavigate(end)}
      >
        <LastPage />
      </Button>
    </>
  );
};

export default PagingControls;
