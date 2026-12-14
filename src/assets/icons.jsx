/**
 * Every icon used in the app comes from this file.
 * Components import app-level names (CheckIcon, UsersIcon, ...) from here and never
 * from '@ant-design/icons' directly, so the icon set can be changed in one place.
 * Each icon accepts a className (size via text-*, color via text-*) and other props.
 */
import {
    AimOutlined,
    AppstoreOutlined,
    ArrowLeftOutlined,
    ArrowRightOutlined,
    BarChartOutlined,
    BulbOutlined,
    CameraOutlined,
    CheckCircleOutlined,
    CheckOutlined,
    CloseOutlined,
    CompassOutlined,
    EditOutlined,
    EyeInvisibleOutlined,
    EyeOutlined,
    FileTextOutlined,
    FireOutlined,
    FlagOutlined,
    FormOutlined,
    GlobalOutlined,
    HeartFilled,
    HeartOutlined,
    InboxOutlined,
    LoadingOutlined,
    LockOutlined,
    LogoutOutlined,
    MenuOutlined,
    MinusOutlined,
    PlusCircleOutlined,
    PlusOutlined,
    QuestionCircleOutlined,
    RightOutlined,
    RiseOutlined,
    RocketOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
    TeamOutlined,
    TrophyOutlined,
    WarningOutlined,
} from '@ant-design/icons';

const icon = (AntIcon, baseClass = '') =>
    function AppIcon({ className = '', ...props }) {
        return <AntIcon aria-hidden="true" className={`${baseClass} ${className}`.trim()} {...props} />;
    };

/* ---------- Actions and navigation ---------- */
export const PlusIcon = icon(PlusOutlined);
export const SearchIcon = icon(SearchOutlined);
export const EditIcon = icon(EditOutlined);
export const CameraIcon = icon(CameraOutlined);
export const MenuIcon = icon(MenuOutlined);
export const LogoutIcon = icon(LogoutOutlined);
export const GlobeIcon = icon(GlobalOutlined);
export const RocketIcon = icon(RocketOutlined);
export const ResultsIcon = icon(BarChartOutlined);
export const TrophyIcon = icon(TrophyOutlined);
export const ArrowLeftIcon = icon(ArrowLeftOutlined);
export const ArrowRightIcon = icon(ArrowRightOutlined);
export const ChevronRightIcon = icon(RightOutlined, 'text-[10px]');

/* ---------- States and answers ---------- */
export const CheckIcon = icon(CheckOutlined);
export const CloseIcon = icon(CloseOutlined);
export const MinusIcon = icon(MinusOutlined);
export const WarningIcon = icon(WarningOutlined);
export const EyeIcon = icon(EyeOutlined);
export const EyeOffIcon = icon(EyeInvisibleOutlined);
export const LoadingIcon = icon(LoadingOutlined);

/* ---------- Admin menu ---------- */
export const QuizzesIcon = icon(FileTextOutlined);
export const NewQuizIcon = icon(PlusCircleOutlined);
export const UsersIcon = icon(TeamOutlined);
export const CategoriesIcon = icon(AppstoreOutlined);

/* ---------- Saved (favorite) quizzes ---------- */
export const HeartIcon = icon(HeartOutlined);
export const HeartFilledIcon = icon(HeartFilled);

/* ---------- Named icons (empty states, status pages, stat cards) ---------- */
const NAMED = {
    warning: WarningOutlined,
    search: SearchOutlined,
    inbox: InboxOutlined,
    compass: CompassOutlined,
    flag: FlagOutlined,
    check: CheckCircleOutlined,
    shield: SafetyCertificateOutlined,
    form: FormOutlined,
    target: AimOutlined,
    edit: EditOutlined,
    lock: LockOutlined,
    rocket: RocketOutlined,
    question: QuestionCircleOutlined,
    team: TeamOutlined,
    fire: FireOutlined,
    rise: RiseOutlined,
    bulb: BulbOutlined,
    trophy: TrophyOutlined,
    file: FileTextOutlined,
};

/** <UiIcon name="warning" /> — for icons chosen by a string; unknown names render nothing */
export function UiIcon({ name, className = '' }) {
    const Icon = NAMED[name];
    return Icon ? <Icon aria-hidden="true" className={className} /> : null;
}
