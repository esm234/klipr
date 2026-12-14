import type { ReactNode, SVGProps } from "react";

const ICON_PATHS = {
  "grid": (
    <>
      <path d="M3.75 8.3C3.75 5.115 5.115 3.75 8.3 3.75L15.7 3.75C18.885 3.75 20.25 5.115 20.25 8.3L20.25 15.7C20.25 18.885 18.885 20.25 15.7 20.25L8.3 20.25C5.115 20.25 3.75 18.885 3.75 15.7L3.75 8.3Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M3.75 12H20.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 3.75V20.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "image": (
    <>
      <path d="M2.75 9.3C2.75 6.115 4.115 4.75 7.3 4.75L16.7 4.75C19.885 4.75 21.25 6.115 21.25 9.3L21.25 14.7C21.25 17.885 19.885 19.25 16.7 19.25L7.3 19.25C4.115 19.25 2.75 17.885 2.75 14.7L2.75 9.3Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M2.754 14.996L7.448 10.302C7.835 9.915 8.165 9.915 8.552 10.302L17.47 19.22" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M15.25 17L17.448 14.802C17.835 14.415 18.165 14.415 18.552 14.802L20.86 17.11" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="16.5" cy="9.5" r="1.5" fill="currentColor"/>
    </>
  ),
  "video": (
    <>
      <path d="M2.75 9.39C2.75 6.842 3.842 5.75 6.39 5.75L10.61 5.75C13.158 5.75 14.25 6.842 14.25 9.39L14.25 14.61C14.25 17.158 13.158 18.25 10.61 18.25L6.39 18.25C3.842 18.25 2.75 17.158 2.75 14.61L2.75 9.39Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M17.25 10.826C17.25 10.423 17.397 10.158 17.739 9.944L19.659 8.744C20.773 8.048 21.25 8.313 21.25 9.626L21.25 14.374C21.25 15.687 20.773 15.952 19.659 15.256L17.739 14.056C17.397 13.842 17.25 13.577 17.25 13.174L17.25 10.826Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "camera": (
    <>
      <path d="M3 9.794C3 7.488 3.988 6.5 6.294 6.5L6.917 6.5C7.535 6.5 7.936 6.273 8.254 5.743L8.846 4.757C9.164 4.227 9.565 4 10.183 4L13.817 4C14.435 4 14.836 4.227 15.154 4.757L15.746 5.743C16.064 6.273 16.465 6.5 17.083 6.5L17.706 6.5C20.012 6.5 21 7.488 21 9.794L21 16.587C21 18.976 19.976 20 17.587 20L6.412 20C4.024 20 3 18.976 3 16.587L3 9.794Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="17.6" cy="9.6" r="0.9" fill="currentColor"/>
    </>
  ),
  "monitor": (
    <>
      <path d="M2.75 8.3C2.75 5.115 4.115 3.75 7.3 3.75L16.7 3.75C19.885 3.75 21.25 5.115 21.25 8.3L21.25 11.7C21.25 14.885 19.885 16.25 16.7 16.25L7.3 16.25C4.115 16.25 2.75 14.885 2.75 11.7L2.75 8.3Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 16.25V19.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8 20.25H16" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "folder": (
    <>
      <path d="M2.75 7.09C2.75 5.452 3.452 4.75 5.09 4.75L8.625 4.75C9.063 4.75 9.367 4.896 9.64 5.238L10.86 6.762C11.133 7.104 11.437 7.25 11.875 7.25L18.065 7.25C20.294 7.25 21.25 8.205 21.25 10.435L21.25 14.7C21.25 17.885 19.885 19.25 16.7 19.25L7.3 19.25C4.115 19.25 2.75 17.885 2.75 14.7L2.75 7.09Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M2.75 11.25H21.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "folder-open": (
    <>
      <g transform="translate(0.2 0)"><path d="M8.714 11.41C8.914 10.773 9.286 10.5 9.954 10.5L19.479 10.5C20.719 10.5 21.091 11.007 20.719 12.19L19.301 16.701C18.74 18.485 17.699 19.25 15.828 19.25L6.25 19.25L8.714 11.41Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M4.764 19.045C3.37 18.622 2.75 17.529 2.75 15.61L2.75 7.09C2.75 5.452 3.452 4.75 5.09 4.75L8.625 4.75C9.063 4.75 9.367 4.896 9.64 5.238L10.86 6.762C11.133 7.104 11.437 7.25 11.875 7.25L16.065 7.25C17.738 7.25 18.694 7.788 19.067 9" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "settings": (
    <>
      <path d="M9.648 5.55C10.026 5.332 10.217 5.054 10.283 4.622L10.384 3.967C10.502 3.195 10.888 2.864 11.669 2.864L12.331 2.864C13.112 2.864 13.498 3.195 13.616 3.967L13.717 4.622C13.783 5.054 13.974 5.332 14.352 5.55L16.41 6.738C16.788 6.957 17.124 6.982 17.531 6.824L18.149 6.583C18.877 6.3 19.356 6.469 19.746 7.145L20.078 7.719C20.468 8.395 20.375 8.894 19.765 9.383L19.248 9.798C18.907 10.071 18.761 10.375 18.761 10.812L18.761 13.188C18.761 13.625 18.907 13.929 19.248 14.202L19.765 14.617C20.375 15.106 20.468 15.605 20.078 16.281L19.746 16.855C19.356 17.531 18.877 17.7 18.149 17.417L17.531 17.176C17.124 17.018 16.788 17.043 16.41 17.262L14.352 18.45C13.974 18.668 13.783 18.946 13.717 19.378L13.616 20.033C13.498 20.805 13.112 21.136 12.331 21.136L11.669 21.136C10.888 21.136 10.502 20.805 10.384 20.033L10.283 19.378C10.217 18.946 10.026 18.668 9.648 18.45L7.59 17.262C7.212 17.043 6.876 17.018 6.469 17.176L5.851 17.417C5.123 17.7 4.644 17.531 4.254 16.855L3.922 16.281C3.532 15.605 3.625 15.106 4.235 14.617L4.752 14.202C5.093 13.929 5.239 13.625 5.239 13.188L5.239 10.812C5.239 10.375 5.093 10.071 4.752 9.798L4.235 9.383C3.625 8.894 3.532 8.395 3.922 7.719L4.254 7.145C4.644 6.469 5.123 6.3 5.851 6.583L6.469 6.824C6.876 6.982 7.212 6.957 7.59 6.738L9.648 5.55Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "sliders": (
    <>
      <circle cx="15.5" cy="6" r="2.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="8.5" cy="12" r="2.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="14.5" cy="18" r="2.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M3.75 6H13.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M17.75 6H20.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M3.75 12H6.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M10.75 12H20.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M3.75 18H12.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M16.75 18H20.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "command": (
    <>
      <path d="M9.12 9.12H14.88V14.88H9.12Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M9.12 9.12V6.24A2.88 2.88 0 1 0 6.24 9.12H9.12" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M14.88 9.12V6.24A2.88 2.88 0 1 1 17.76 9.12H14.88" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M9.12 14.88H6.24A2.88 2.88 0 1 0 9.12 17.76V14.88" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M14.88 14.88H17.76A2.88 2.88 0 1 1 14.88 17.76V14.88" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "keyboard": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M16 15H8M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8.4 19h7.2c2.24 0 3.36 0 4.216-.436a4 4 0 0 0 1.748-1.748C22 15.96 22 14.84 22 12.6v-1.2c0-2.24 0-3.36-.436-4.216a4 4 0 0 0-1.748-1.748C18.96 5 17.84 5 15.6 5H8.4c-2.24 0-3.36 0-4.216.436a4 4 0 0 0-1.748 1.748C2 8.04 2 9.16 2 11.4v1.2c0 2.24 0 3.36.436 4.216a4 4 0 0 0 1.748 1.748C5.04 19 6.16 19 8.4 19Z"/>
    </>
  ),
  "info": (
    <>
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 11V16.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><circle cx="12" cy="7.75" r="1" fill="currentColor"/>
    </>
  ),
  "copy": (
    <>
      <path d="M8.25 11.89C8.25 9.342 9.342 8.25 11.89 8.25L16.61 8.25C19.158 8.25 20.25 9.342 20.25 11.89L20.25 16.61C20.25 19.158 19.158 20.25 16.61 20.25L11.89 20.25C9.342 20.25 8.25 19.158 8.25 16.61L8.25 11.89Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M15.75 8.25L15.75 7.39C15.75 4.842 14.658 3.75 12.11 3.75L7.39 3.75C4.842 3.75 3.75 4.842 3.75 7.39L3.75 12.11C3.75 14.658 4.842 15.75 7.39 15.75L8.25 15.75" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "clipboard": (
    <>
      <path d="M4.75 8.25C4.75 5.8 5.8 4.75 8.25 4.75L8.25 4.75L8.25 4.05C8.25 3.14 8.64 2.75 9.55 2.75L14.45 2.75C15.36 2.75 15.75 3.14 15.75 4.05L15.75 4.75L15.75 4.75C18.2 4.75 19.25 5.8 19.25 8.25L19.25 16.7C19.25 19.885 17.885 21.25 14.7 21.25L9.3 21.25C6.115 21.25 4.75 19.885 4.75 16.7L4.75 8.25Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8.25 4.75L8.25 5.45C8.25 6.36 8.64 6.75 9.55 6.75L14.45 6.75C15.36 6.75 15.75 6.36 15.75 5.45L15.75 4.75" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8.5 12H15.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8.5 16H13.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "trash": (
    <>
      <g transform="translate(0 -0.13)"><path d="M5.5 7L18.5 7L17.687 17.972C17.556 19.742 16.739 20.5 14.965 20.5L9.035 20.5C7.261 20.5 6.444 19.742 6.313 17.972L5.5 7Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M3.5 7H20.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M9 7L9 5.05C9 4.14 9.39 3.75 10.3 3.75L13.7 3.75C14.61 3.75 15 4.14 15 5.05L15 7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M10 11V16.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M14 11V16.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "edit": (
    <>
      <g transform="translate(-0.7 0.7)"><path d="M7.611 17.636C6.476 17.898 6.102 17.524 6.364 16.389L7.008 13.596C7.038 13.469 7.09 13.375 7.182 13.282L14.864 5.601C15.829 4.635 16.656 4.635 17.621 5.601L18.399 6.379C19.365 7.344 19.365 8.171 18.399 9.136L10.718 16.818C10.625 16.91 10.531 16.962 10.404 16.992L7.611 17.636Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M13.414 7.05L16.95 10.586" stroke="currentColor" strokeWidth="1.65" strokeLinecap="butt" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "download": (
    <>
      <path d="M12 3.5L12 14.345" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M7.5 10.5L10.621 13.621C11.586 14.586 12.414 14.586 13.379 13.621L16.5 10.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M4 15.5L4 16.6C4 19.33 5.17 20.5 7.9 20.5L16.1 20.5C18.83 20.5 20 19.33 20 16.6L20 15.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "external-link": (
    <>
      <g transform="translate(-0.25 0.25)"><path d="M9.5 4.75L8 4.75C5.725 4.75 4.75 5.725 4.75 8L4.75 16C4.75 18.275 5.725 19.25 8 19.25L16 19.25C18.275 19.25 19.25 18.275 19.25 16L19.25 14.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M11.5 12.5L19.287 4.713" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M14 4.25L17.8 4.25C19.165 4.25 19.75 4.835 19.75 6.2L19.75 10" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "search": (
    <>
      <circle cx="10.5" cy="10.5" r="7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M15.6 15.6L20.5 20.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M7.5 10.5A3 3 0 0 1 10.5 7.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "close": (
    <>
      <path d="M6 6L18 18" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M18 6L6 18" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "check": (
    <>
      <g transform="translate(0 0.03)"><path d="M4.5 12.25L8.397 16.147C9.169 16.919 9.831 16.919 10.603 16.147L19.5 7.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "play": (
    <>
      <g transform="translate(-0.45 0)"><path d="M5.25 6.157C5.25 3.772 6.131 3.268 8.188 4.475L18.137 10.319C20.141 11.496 20.141 12.504 18.137 13.681L8.188 19.525C6.131 20.732 5.25 20.228 5.25 17.843L5.25 6.157Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "stop": (
    <>
      <path d="M4.25 8.345C4.25 5.478 5.478 4.25 8.345 4.25L15.655 4.25C18.521 4.25 19.75 5.478 19.75 8.345L19.75 15.655C19.75 18.521 18.521 19.75 15.655 19.75L8.345 19.75C5.478 19.75 4.25 18.521 4.25 15.655L4.25 8.345Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "pause": (
    <>
      <path d="M4.75 4.95C4.75 3.585 5.335 3 6.7 3L7.8 3C9.165 3 9.75 3.585 9.75 4.95L9.75 19.05C9.75 20.415 9.165 21 7.8 21L6.7 21C5.335 21 4.75 20.415 4.75 19.05L4.75 4.95Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M14.25 4.95C14.25 3.585 14.835 3 16.2 3L17.3 3C18.665 3 19.25 3.585 19.25 4.95L19.25 19.05C19.25 20.415 18.665 21 17.3 21L16.2 21C14.835 21 14.25 20.415 14.25 19.05L14.25 4.95Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "undo": (
    <>
      <g transform="translate(-0.32 -0.25)"><path d="M4.655 9H14.5A5.5 5.5 0 0 1 14.5 20H10.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8.5 13.5L5.379 10.379C4.414 9.414 4.414 8.586 5.379 7.621L8.5 4.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "redo": (
    <>
      <g transform="translate(0.32 -0.25)"><path d="M19.345 9H9.5A5.5 5.5 0 0 0 9.5 20H13.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M15.5 13.5L18.621 10.379C19.586 9.414 19.586 8.586 18.621 7.621L15.5 4.5" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "type": (
    <>
      <path d="M4.75 7L4.75 6.05C4.75 5.14 5.14 4.75 6.05 4.75L17.95 4.75C18.86 4.75 19.25 5.14 19.25 6.05L19.25 7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 4.75V19.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M9.25 19.25H14.75" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "arrow-up-right": (
    <>
      <path d="M6.697 17.303L16.84 7.16" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M8.818 6.697L15.353 6.697C16.718 6.697 17.303 7.282 17.303 8.647L17.303 15.182" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "crop": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M6 18h8.8c1.12 0 1.68 0 2.108-.218a2 2 0 0 0 .874-.874C18 16.48 18 15.92 18 14.8V6M6 18H2m4 0v4m0-4V9.2c0-1.12 0-1.68.218-2.108a2 2 0 0 1 .874-.874C7.52 6 8.08 6 9.2 6H18m0-4v4m0 0h4"/>
    </>
  ),
  "blur": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M9 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M9 4h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M9 20h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M15 4h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M15 20h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M20 15h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M20 9h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M4 9h.01"/><path stroke="currentColor" strokeLinecap="round" strokeWidth="1.65" d="M4 15h.01"/><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M9 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M15 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M15 16a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/>
    </>
  ),
  "pencil": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M9.012 13 8 14.693v5.538M9.012 13 12 8l2.988 5m-5.976 0h5.976m0 0L16 14.693v5.538m0 0a9.15 9.15 0 1 0-8 0m8 0a9.1 9.1 0 0 1-4 .919 9.1 9.1 0 0 1-4-.919"/>
    </>
  ),
  "frame": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M7 3v4m0 0v10M7 7h10M7 7H3m4 10v4m0-4h10M7 17H3M21 7h-4m0 0V3m0 4v10m0 0v4m0-4h4"/>
    </>
  ),
  "fullscreen": (
    <>
      <path fill="currentColor" d="M17 8v8H7V8z" stroke="currentColor"/><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M21 17V7a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3Z"/><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M17 8v8H7V8z"/>
    </>
  ),
  "record": (
    <>
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" d="M21 15.604c-.027 1.387-.124 2.245-.481 2.946a4.5 4.5 0 0 1-1.969 1.969c-.7.357-1.56.454-2.946.481M21 8.396c-.027-1.387-.124-2.245-.481-2.946a4.5 4.5 0 0 0-1.969-1.97c-.7-.357-1.56-.454-2.946-.481M8.396 3c-1.387.027-2.245.124-2.946.481A4.5 4.5 0 0 0 3.48 5.45c-.357.7-.454 1.56-.481 2.946m0 7.208c.027 1.387.124 2.245.481 2.946a4.5 4.5 0 0 0 1.97 1.97c.7.357 1.56.454 2.946.481m6.645-7.288.901.72a.901.901 0 0 0 1.464-.703v-3.458a.901.901 0 0 0-1.464-.704l-.9.72a.9.9 0 0 0-.339.704v2.018a.9.9 0 0 0 .338.703Zm-4.843 1.892h.901c1.261 0 1.892 0 2.374-.245.424-.216.768-.561.984-.985.246-.482.246-1.113.246-2.374s0-1.892-.245-2.374a2.25 2.25 0 0 0-.985-.984c-.482-.246-1.113-.246-2.374-.246h-.901c-1.261 0-1.892 0-2.374.246a2.24 2.24 0 0 0-.984.984c-.246.482-.246 1.113-.246 2.374s0 1.892.246 2.374c.215.424.56.768.984.984.482.246 1.113.246 2.374.246Z"/>
    </>
  ),
  "microphone": (
    <>
      <g transform="translate(0 -0.13)"><path d="M9 6A3 3 0 0 1 15 6V11A3 3 0 0 1 9 11Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M4.75 11A7.25 7.25 0 0 0 19.25 11" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 18.25V21.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M9 21.25H15" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "volume": (
    <>
      <path d="M3.5 10.8C3.5 9.89 3.89 9.5 4.8 9.5L7.101 9.5C7.38 9.5 7.589 9.42 7.797 9.233L9.896 7.343C11.719 5.703 12.5 6.051 12.5 8.503L12.5 15.497C12.5 17.949 11.719 18.297 9.896 16.657L7.797 14.767C7.589 14.58 7.38 14.5 7.101 14.5L4.8 14.5C3.89 14.5 3.5 14.11 3.5 13.2L3.5 10.8Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M15.75 9.32A3.5 3.5 0 0 1 15.75 14.68" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M18 6.64A7 7 0 0 1 18 17.36" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "volume-mute": (
    <>
      <g transform="translate(-0.25 0)"><path d="M3.5 10.8C3.5 9.89 3.89 9.5 4.8 9.5L7.101 9.5C7.38 9.5 7.589 9.42 7.797 9.233L9.896 7.343C11.719 5.703 12.5 6.051 12.5 8.503L12.5 15.497C12.5 17.949 11.719 18.297 9.896 16.657L7.797 14.767C7.589 14.58 7.38 14.5 7.101 14.5L4.8 14.5C3.89 14.5 3.5 14.11 3.5 13.2L3.5 10.8Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M16.5 9.75L21 14.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M21 9.75L16.5 14.25" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "refresh": (
    <>
      <g transform="translate(0.03 0.35)"><path d="M19.048 14.565A7.5 7.5 0 1 1 17.303 6.697L18.961 8.355" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M19.425 3.818L19.425 6.868C19.425 8.233 18.84 8.818 17.475 8.818L14.425 8.818" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
  "plus": (
    <>
      <path d="M12 5V19" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M5 12H19" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "sun": (
    <>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M19 12L21 12" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M16.95 16.95L18.364 18.364" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 19L12 21" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M7.05 16.95L5.636 18.364" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M5 12L3 12" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M7.05 7.05L5.636 5.636" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M12 5L12 3" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/><path d="M16.95 7.05L18.364 5.636" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/>
    </>
  ),
  "moon": (
    <>
      <g transform="translate(0.03 -0.03)"><path d="M20.25 14.5A8.5 8.5 0 1 1 9.5 3.75A9 9 0 0 0 20.25 14.5Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"/></g>
    </>
  ),
} as const satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICON_PATHS;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 18, className, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
