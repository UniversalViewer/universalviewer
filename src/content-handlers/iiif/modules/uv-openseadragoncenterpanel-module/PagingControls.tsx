import React from "react";
import Button from "../uv-shared-module/Button";
import {
  FirstPage,
  LastPage,
  NextPage,
  PreviousPage,
} from "../uv-shared-module/Icons";

export enum PagingDirection {
  First = "first",
  Prev = "prev",
  Next = "next",
  Last = "last",
}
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
    [PagingDirection.First]: content.firstImage,
    [PagingDirection.Prev]: content.previousImage,
    [PagingDirection.Next]: content.nextImage,
    [PagingDirection.Last]: content.lastImage,
  };

  const start = rtl ? PagingDirection.Last : PagingDirection.First;
  const back = rtl ? PagingDirection.Next : PagingDirection.Prev;
  const forward = rtl ? PagingDirection.Prev : PagingDirection.Next;
  const end = rtl ? PagingDirection.First : PagingDirection.Last;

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
