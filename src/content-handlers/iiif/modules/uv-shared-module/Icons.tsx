import React from "react";

interface IconProps {
  className?: string;
  width?: number | string;
  height?: number | string;
  fill?: string;
  style?: React.CSSProperties;
}

export const AdjustImage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
  >
    <path d="M15 8C18.866 8 22 11.134 22 15C22 18.866 18.866 22 15 22C13.4633 22 12.0432 21.5035 10.8887 20.6641C10.8667 20.6482 10.844 20.6333 10.8223 20.6172C10.7748 20.5818 10.7291 20.5443 10.6826 20.5078C10.4615 20.3346 10.2492 20.1496 10.0498 19.9502C9.83803 19.7384 9.64208 19.5125 9.45996 19.2764C8.54553 18.0935 8 16.6108 8 15C8 13.3344 8.58238 11.8053 9.55371 10.6035C9.70911 10.4108 9.8741 10.2255 10.0498 10.0498C10.2494 9.85024 10.4613 9.66449 10.6826 9.49121C10.7291 9.45472 10.7748 9.41717 10.8223 9.38184C10.844 9.36568 10.8667 9.35086 10.8887 9.33496C12.0431 8.49569 13.4635 8 15 8ZM15 20C17.7614 20 20 17.7614 20 15C20 12.2386 17.7614 10 15 10V20Z" />
  </svg>
);

export const Bookmark: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <polygon points="20,23.1 15,19.1 10,23 10,8 20,8" />
    </g>
  </svg>
);

export const CollapseRightPanel: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M8 8L22 8L22 22L8 22L8 8ZM20 10L18 10L18 20L20 20L20 10ZM16 10L10 10L10 20L16 20L16 10ZM12 11L15 15L12 19L12 11Z" />
    <rect x="37" y="20" width="8" height="8" />
    <rect x="53" y="21" width="8" height="8" />
  </svg>
);

export const CollapseLeftPanel: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M22 22H8V8H22V22ZM10 20H12V10H10V20ZM14 20H20V10H14V20ZM18 19L15 15L18 11V19Z" />
    <rect x="37" y="20" width="8" height="8" />
    <rect x="53" y="21" width="8" height="8" />
  </svg>
);

export const Download: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M19.4,14.1L15,18.5l-4.4-4.4l1.2-1.3L14,15V8h2v7l2.2-2.1L19.4,14.1z M20,17v3c-3.3,0-6.7,0-10,0
        v-3H8c0,1.7,0,3.3,0,5c4.7,0,9.3,0,14,0c0-1.7,0-3.3,0-5H20z"
    />
  </svg>
);

export const ExitFullScreen: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g id="XMLID_467_">
      <polygon points="22,17 19.3,17 17,17 17,18.6 17,22 19,22 19,19 22,19 	" />
      <polygon points="17,8 17,10.7 17,13 18.6,13 22,13 22,11 19,11 19,8 	" />
      <polygon points="8,13 10.7,13 13,13 13,11.4 13,8 11,8 11,11 8,11 	" />
      <polygon points="13,22 13,19.3 13,17 11.4,17 8,17 8,19 11,19 11,22 	" />
    </g>
  </svg>
);

export const ExpandRightPanel: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M8 8L22 8L22 22L8 22L8 8ZM20 10L18 10L18 20L20 20L20 10ZM16 10L10 10L10 20L16 20L16 10ZM11 15L14 11L14 19L11 15Z" />
    <rect x="30" y="22" width="8" height="8" />
    <rect x="53" y="21" width="8" height="8" />
  </svg>
);

export const ExpandLeftPanel: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M22 22H8V8H22V22ZM10 20H12V10H10V20ZM14 20H20V10H14V20ZM19 15L16 19V11L19 15Z" />
  </svg>
);

export const Feedback: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M24 10.0005L15 17L6 10.0005L6.85714 8L15 14.333L23.1429 8L24 10.0005Z"
      fill="white"
    />
    <rect x="6" y="8" width="2" height="14" fill="white" />
    <rect x="22" y="8" width="2" height="14" fill="white" />
    <rect x="6" y="20" width="18" height="2" fill="white" />
    <rect x="6" y="8" width="18" height="2" fill="white" />
  </svg>
);

export const FirstPage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <path d="M19.5,8V22l-7-7L19.5,8z M10.5,22h2V8h-2V22z" />
    </g>
  </svg>
);

export const FitImage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M10 20H13V22H8V17H10V20ZM22 22H17V20H20V17H22V22ZM15 12C16.6569 12 18 13.3431 18 15C18 16.6569 16.6569 18 15 18C13.3431 18 12 16.6569 12 15C12 13.3431 13.3431 12 15 12ZM15 13.5C14.1716 13.5 13.5 14.1716 13.5 15C13.5 15.8284 14.1716 16.5 15 16.5C15.8284 16.5 16.5 15.8284 16.5 15C16.5 14.1716 15.8284 13.5 15 13.5ZM13 10H10V13H8V8H13V10ZM22 13H20V10H17V8H22V13Z" />
  </svg>
);

export const FullScreen: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <polygon points="13,8 10.3,8 8,8 8,9.6 8,13 10,13 10,10 13,10 	" />
      <polygon points="8,17 8,19.7 8,22 9.6,22 13,22 13,20 10,20 10,17 	" />
      <polygon points="17,22 19.7,22 22,22 22,20.4 22,17 20,17 20,20 17,20 	" />
      <polygon points="22,13 22,10.3 22,8 20.4,8 17,8 17,10 20,10 20,13 	" />
    </g>
  </svg>
);

export const Gallery: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M14,14H8V8h6V14z M22,8h-6v6h6V8z M14,16H8v6h6V16z M22,16h-6v6h6V16z" />
  </svg>
);

export const Help: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M14.9 22.1C15.3 22.1 15.7 22 16 21.7C16.3 21.4 16.4 21.1 16.4 20.6C16.4 20.1 16.3 19.8 16 19.5C15.7 19.2 15.4 19.1 14.9 19.1C14.5 19.1 14.1 19.2 13.8 19.5C13.5 19.8 13.4 20.1 13.4 20.6C13.4 21.1 13.5 21.4 13.8 21.7C14.1 22 14.5 22.1 14.9 22.1Z" />
    <path d="M13.8 17.5H16C16 16.8 16.1 16.3 16.2 16C16.3 15.7 16.8 15.1 17.5 14.5C18 14 18.4 13.5 18.7 13C19 12.5 19.1 12 19.1 11.3C19.1 10.2 18.7 9.3 17.9 8.7C17.1 8.1 16.1 7.8 15 7.8C13.9 7.8 13 8.1 12.3 8.7C11.6 9.3 11.1 10 10.8 10.8L12.8 11.6C12.9 11.2 13.1 10.9 13.5 10.4C13.8 10 14.4 9.8 15.1 9.8C15.7 9.8 16.2 10 16.5 10.3C16.8 10.6 17 11 17 11.4C17 11.8 16.9 12.2 16.6 12.5C16.4 12.8 16.1 13.2 15.7 13.5C14.8 14.3 14.3 14.9 14.1 15.3C13.9 15.8 13.8 16.5 13.8 17.5Z" />
  </svg>
);

export const LastPage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M17.5,15l-7,7V8L17.5,15z M19.5,8h-2v14h2V8z" />
  </svg>
);

export const Layers: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M15 23L7 17.1207L8.46667 16.0709L15 20.8583L21.5333 16.0709L23 17.1207L15 23ZM15 18.7585L7 12.8793L15 7L23 12.8793L15 18.7585ZM15 16.6168L20.1111 12.8793L15 9.14173L9.88889 12.8793L15 16.6168Z" />
  </svg>
);

export const NextPage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <polygon points="19,15 12,22 12,8 " />
  </svg>
);

export const OneUp: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <rect x="10" y="8" width="10" height="14" />
    </g>
  </svg>
);

export const Open: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M8 8H14V10H10V20H20V16H22V22H8V8ZM16 8H22V14H20V11.4142L13.2071 18.2071L11.7929 16.7929L18.5858 10H16V8Z" />
  </svg>
);

export const PreviousPage: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <polygon points="11.5,15 18.5,22 18.5,8 " />
  </svg>
);

export const Print: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <polygon points="21,14 21,19 20,19 20,17 10,17 10,19 9,19 9,14 10,14 20,14 			" />
      <path
        d="M19,13V9h-8v4H19z M19,22v-2v-1v-1h-8v1v1v2H19z M21,19v-5h-1H10H9v5h1v-2h10v2H21z M22,13v7
				h-2v3H10v-3H8v-7h2V8h10v5H22z"
      />
    </g>
  </svg>
);

export const Rotate: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M15 22C13.04 22 11.36 21.3467 10.0533 19.9467C8.74667 18.5467 8 16.96 8 15C8 13.04 8.65333 11.36 10.0533 10.0533C11.4533 8.74667 13.04 8 15 8C16.0267 8 16.96 8.18667 17.8933 8.65333C18.8267 9.12 19.5733 9.68 20.2267 10.4267V8H22V14.16H15.84V12.3867H19.48C19.0133 11.5467 18.36 10.8933 17.52 10.4267C16.8667 9.96 15.9333 9.77333 15 9.77333C13.5067 9.77333 12.2933 10.24 11.2667 11.2667C10.24 12.2933 9.77333 13.5067 9.77333 15C9.77333 16.4933 10.24 17.7067 11.2667 18.7333C12.2933 19.76 13.5067 20.2267 15 20.2267C16.12 20.2267 17.1467 19.9467 18.08 19.2933C19.0133 18.64 19.5733 17.8 19.9467 16.7733H21.8133C21.44 18.36 20.6 19.5733 19.2933 20.6C17.9867 21.6267 16.5867 22 15 22Z" />
  </svg>
);

export const Search: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M22.3,20.2l-3.6-3.6c0.5-0.8,0.8-1.8,0.8-2.9c0-3.2-2.6-5.8-5.8-5.8S8,10.6,8,13.8
      c0,3.2,2.6,5.8,5.8,5.8c1,0,2-0.3,2.9-0.8l3.6,3.6L22.3,20.2z M10,13.8c0-2.1,1.7-3.8,3.8-3.8s3.8,1.7,3.8,3.8s-1.7,3.8-3.8,3.8
      S10,15.8,10,13.8z"
    />
  </svg>
);

export const Settings: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M20.5,13.5c-0.1-0.5-0.3-1-0.6-1.4l1.1-1.6C20.5,10,20,9.4,19.4,8.9L17.9,10
	c-0.4-0.3-0.9-0.4-1.4-0.6l-0.3-1.9c-0.8,0-1.6,0-2.4,0l-0.3,2c-0.5,0.1-1,0.3-1.4,0.6l-1.6-1.1C9.9,9.5,9.4,10,8.8,10.6l1.2,1.6
	c-0.3,0.4-0.4,0.9-0.6,1.4l-1.9,0.3c0,0.8,0,1.6,0,2.4l2,0.3c0.1,0.5,0.3,1,0.6,1.4l-1.2,1.6c0.6,0.6,1.1,1.1,1.7,1.7l1.6-1.2
	c0.4,0.2,0.9,0.4,1.4,0.5l0.3,1.9c0.8,0,1.6,0,2.4,0l0.3-2c0.5-0.1,0.9-0.3,1.4-0.6l1.6,1.2c0.6-0.6,1.1-1.1,1.7-1.7L20,17.8
	c0.2-0.4,0.4-0.9,0.5-1.4l1.9-0.3c0-0.8,0-1.6,0-2.4L20.5,13.5z M15,17.6c-3.3,0-3.3-5.2,0-5.2S18.3,17.6,15,17.6z"
    />
  </svg>
);

export const Share: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  fill = "currentColor",
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M19.3,16.5c-0.8,0-1.4,0.3-1.9,0.8l-3.9-1.9c0-0.2,0.1-0.4,0.1-0.6c0,0,0-0.1,0-0.1l3.8-1.9
	c0.5,0.5,1.2,0.8,1.9,0.8c1.5,0,2.8-1.2,2.8-2.8C22,9.2,20.8,8,19.3,8s-2.8,1.2-2.8,2.8c0,0,0,0.1,0,0.1l-3.8,1.9
	c-0.5-0.5-1.2-0.8-1.9-0.8C9.2,12,8,13.2,8,14.8c0,1.5,1.2,2.8,2.8,2.8c0.6,0,1.1-0.2,1.6-0.5l4.2,2.1c0,0,0,0.1,0,0.1
	c0,1.5,1.2,2.8,2.8,2.8s2.8-1.2,2.8-2.8C22,17.7,20.8,16.5,19.3,16.5z"
    />
  </svg>
);

export const TwoUp: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <g>
      <g>
        <rect x="4" y="8" width="10" height="14" />
      </g>
      <g>
        <rect x="16" y="8" width="10" height="14" />
      </g>
    </g>
  </svg>
);

export const ZoomIn: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <path d="M16 14H20V16H16V20H14V16H10V14H14V10H16V14Z" />
  </svg>
);

export const ZoomOut: React.FC<IconProps> = ({
  className = "",
  width = 30,
  height = 30,
  style = {},
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 30 30"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={style}
    aria-hidden="true"
    focusable="false"
  >
    <rect x="10" y="14" width="10" height="2" />
  </svg>
);
