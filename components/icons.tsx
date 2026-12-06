/**
 * The app's icons: Phosphor (https://phosphoricons.com).
 * Interface icons are bold. Bigger moments (question-type tiles, empty states,
 * the floating + button) use the duotone versions exported at the bottom.
 * These come from Phosphor's server-safe build, so they work in server and client components alike.
 */
import type { Icon as PhosphorIcon, IconProps } from "@phosphor-icons/react";
import {
  ArchiveIcon as Archive,
  ArrowCounterClockwiseIcon as ArrowCounterClockwise,
  ArrowDownIcon as ArrowDown,
  ArrowSquareOutIcon as ArrowSquareOut,
  ArrowUpIcon as ArrowUp,
  ArrowsClockwiseIcon as ArrowsClockwise,
  ArrowsDownUpIcon as ArrowsDownUp,
  BooksIcon as Books,
  BuildingsIcon as Buildings,
  CalendarBlankIcon as CalendarBlank,
  CalendarPlusIcon as CalendarPlus,
  CaretDownIcon as CaretDown,
  CaretLeftIcon as CaretLeft,
  CaretRightIcon as CaretRight,
  CaretUpIcon as CaretUp,
  ChartBarIcon as ChartBar,
  CheckIcon as Check,
  CheckCircleIcon as CheckCircle,
  CircleIcon as Circle,
  CheckSquareIcon as CheckSquare,
  ChecksIcon as Checks,
  CircleNotchIcon as CircleNotch,
  CopyIcon as Copy,
  CursorClickIcon as CursorClick,
  DotsSixVerticalIcon as DotsSixVertical,
  DotsThreeVerticalIcon as DotsThreeVertical,
  DownloadSimpleIcon as DownloadSimple,
  EnvelopeSimpleIcon as EnvelopeSimple,
  EyeIcon as Eye,
  EyeSlashIcon as EyeSlash,
  FileCsvIcon as FileCsv,
  FlagIcon as Flag,
  GearIcon as Gear,
  HouseIcon as House,
  ImageIcon as Image,
  InfoIcon as Info,
  KeyIcon as Key,
  ListBulletsIcon as ListBullets,
  ListChecksIcon as ListChecks,
  MagnifyingGlassIcon as MagnifyingGlass,
  MapPinIcon as MapPin,
  MonitorIcon as Monitor,
  LockSimpleIcon as LockSimple,
  SquaresFourIcon as SquaresFour,
  MoonIcon as Moon,
  MusicNotesIcon as MusicNotes,
  PencilSimpleIcon as PencilSimple,
  PlayIcon as Play,
  PlusIcon as Plus,
  QuestionIcon as Question,
  RulerIcon as Ruler,
  ShuffleIcon as Shuffle,
  SlidersHorizontalIcon as SlidersHorizontal,
  ShieldCheckIcon as ShieldCheck,
  SignOutIcon as SignOut,
  SparkleIcon as Sparkle,
  SpeakerHighIcon as SpeakerHigh,
  SpeakerSlashIcon as SpeakerSlash,
  SquareIcon as Square,
  SunIcon as Sun,
  TagIcon as Tag,
  TextBIcon as TextB,
  TextItalicIcon as TextItalic,
  TextboxIcon as Textbox,
  ToggleLeftIcon as ToggleLeft,
  TrashIcon as Trash,
  TrophyIcon as Trophy,
  UploadSimpleIcon as UploadSimple,
  UserIcon as User,
  UsersThreeIcon as UsersThree,
  WarningIcon as Warning,
  WarningCircleIcon as WarningCircle,
  XIcon as X,
  XCircleIcon as XCircle,
} from "@phosphor-icons/react/dist/ssr";

/** Any icon in this module. */
export type AppIcon = (props: IconProps) => React.ReactElement;

function withWeight(Glyph: PhosphorIcon, weight: IconProps["weight"], name: string): AppIcon {
  const WeightedIcon = (props: IconProps) => <Glyph weight={weight} {...props} />;
  WeightedIcon.displayName = name;
  return WeightedIcon;
}

const bold = (Glyph: PhosphorIcon, name: string) => withWeight(Glyph, "bold", name);
const duotone = (Glyph: PhosphorIcon, name: string) => withWeight(Glyph, "duotone", name);

// ---------- interface icons (bold) ----------
// Named for what they do in the app, so a glyph can change without touching every file.

export const HouseIcon = bold(House, "HouseIcon");
export const LibraryIcon = bold(Books, "LibraryIcon");
export const ShuffleIcon = bold(Shuffle, "ShuffleIcon");
export const PlayIcon = bold(Play, "PlayIcon");
export const MapPinIcon = bold(MapPin, "MapPinIcon");
export const CalendarIcon = bold(CalendarBlank, "CalendarIcon");
export const ListChecksIcon = bold(ListChecks, "ListChecksIcon");
export const PencilIcon = bold(PencilSimple, "PencilIcon");
export const ArchiveIcon = bold(Archive, "ArchiveIcon");
export const RestoreIcon = bold(ArrowCounterClockwise, "RestoreIcon");
export const Trash2Icon = bold(Trash, "Trash2Icon");
export const CheckIcon = bold(Check, "CheckIcon");
export const XIcon = bold(X, "XIcon");
export const PlusIcon = bold(Plus, "PlusIcon");
export const SparklesIcon = bold(Sparkle, "SparklesIcon");
export const LoaderCircleIcon = bold(CircleNotch, "LoaderCircleIcon");
export const CircleAlertIcon = bold(WarningCircle, "CircleAlertIcon");
export const CircleCheckIcon = bold(CheckCircle, "CircleCheckIcon");
export const CircleIcon = bold(Circle, "CircleIcon");
export const CircleHelpIcon = bold(Question, "CircleHelpIcon");
export const CircleXIcon = bold(XCircle, "CircleXIcon");
export const ChevronRightIcon = bold(CaretRight, "ChevronRightIcon");
export const ChevronLeftIcon = bold(CaretLeft, "ChevronLeftIcon");
export const ChevronDownIcon = bold(CaretDown, "ChevronDownIcon");
export const ChevronUpIcon = bold(CaretUp, "ChevronUpIcon");
export const SearchIcon = bold(MagnifyingGlass, "SearchIcon");
export const Volume2Icon = bold(SpeakerHigh, "Volume2Icon");
export const VolumeXIcon = bold(SpeakerSlash, "VolumeXIcon");
export const SunIcon = bold(Sun, "SunIcon");
export const MoonIcon = bold(Moon, "MoonIcon");
export const SquareIcon = bold(Square, "SquareIcon");
export const SquareCheckIcon = bold(CheckSquare, "SquareCheckIcon");
export const SettingsIcon = bold(Gear, "SettingsIcon");
export const RefreshCwIcon = bold(ArrowsClockwise, "RefreshCwIcon");
export const MonitorIcon = bold(Monitor, "MonitorIcon");
export const LogOutIcon = bold(SignOut, "LogOutIcon");
export const ImageIcon = bold(Image, "ImageIcon");
export const FlagIcon = bold(Flag, "FlagIcon");
export const EyeIcon = bold(Eye, "EyeIcon");
export const EyeOffIcon = bold(EyeSlash, "EyeOffIcon");
export const ExternalLinkIcon = bold(ArrowSquareOut, "ExternalLinkIcon");
export const CopyIcon = bold(Copy, "CopyIcon");
export const CheckCheckIcon = bold(Checks, "CheckCheckIcon");
export const ArrowUpIcon = bold(ArrowUp, "ArrowUpIcon");
export const ArrowDownIcon = bold(ArrowDown, "ArrowDownIcon");
export const UploadIcon = bold(UploadSimple, "UploadIcon");
export const FileSpreadsheetIcon = bold(FileCsv, "FileSpreadsheetIcon");
export const ShieldCheckIcon = bold(ShieldCheck, "ShieldCheckIcon");
export const UserIcon = bold(User, "UserIcon");
export const KeyIcon = bold(Key, "KeyIcon");
export const MailIcon = bold(EnvelopeSimple, "MailIcon");
export const OrganizationIcon = bold(Buildings, "OrganizationIcon");

// Question types, in chips and lists.
export const MousePointerClickIcon = bold(CursorClick, "MousePointerClickIcon");
export const ArrowUpDownIcon = bold(ArrowsDownUp, "ArrowUpDownIcon");
export const RulerIcon = bold(Ruler, "RulerIcon");
export const TextCursorInputIcon = bold(Textbox, "TextCursorInputIcon");
export const InfoIcon = bold(Info, "InfoIcon");
export const TrueFalseIcon = bold(ToggleLeft, "TrueFalseIcon");
export const PollIcon = bold(ChartBar, "PollIcon");
export const MusicIcon = bold(MusicNotes, "MusicIcon");
export const LockIcon = bold(LockSimple, "LockIcon");
export const CardsViewIcon = bold(SquaresFour, "CardsViewIcon");
export const DragHandleIcon = bold(DotsSixVertical, "DragHandleIcon");
export const FiltersIcon = bold(SlidersHorizontal, "FiltersIcon");
export const TagIcon = bold(Tag, "TagIcon");
/** Row and item menus: three vertical dots. */
export const EllipsisIcon = bold(DotsThreeVertical, "EllipsisIcon");
export const DownloadIcon = bold(DownloadSimple, "DownloadIcon");
export const BoldIcon = bold(TextB, "BoldIcon");
export const ItalicIcon = bold(TextItalic, "ItalicIcon");
export const BulletListIcon = bold(ListBullets, "BulletListIcon");
export const WarningIcon = bold(Warning, "WarningIcon");
export const ErrorStateIcon = duotone(Warning, "ErrorStateIcon");
export const NotFoundIcon = duotone(Question, "NotFoundIcon");

// ---------- bigger moments (duotone) ----------

export const QUESTION_TYPE_TILE_ICONS = {
  button: duotone(CursorClick, "ButtonTileIcon"),
  checkbox: duotone(ListChecks, "CheckboxTileIcon"),
  reorder: duotone(ArrowsDownUp, "ReorderTileIcon"),
  range: duotone(Ruler, "RangeTileIcon"),
  typeanswer: duotone(Textbox, "TypeAnswerTileIcon"),
  music: duotone(MusicNotes, "MusicTileIcon"),
  info: duotone(Info, "InfoTileIcon"),
  truefalse: duotone(ToggleLeft, "TrueFalseTileIcon"),
  poll: duotone(ChartBar, "PollTileIcon"),
} as const;

export const EmptyQuizzesIcon = duotone(Trophy, "EmptyQuizzesIcon");
export const TrophyTileIcon = duotone(Trophy, "TrophyTileIcon");
export const UsersIcon = bold(UsersThree, "UsersIcon");
export const EmptyLibraryIcon = duotone(CalendarPlus, "EmptyLibraryIcon");
export const EmptyLiveIcon = duotone(Play, "EmptyLiveIcon");
export const EmptyQuestionsIcon = duotone(ListChecks, "EmptyQuestionsIcon");
export const FabPlusIcon = duotone(Plus, "FabPlusIcon");
export const UploadTileIcon = duotone(UploadSimple, "UploadTileIcon");
