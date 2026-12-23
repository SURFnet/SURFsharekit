import React, {useEffect, useState} from "react";
import './dashboard.scss';
import {StorageKey, useAppStorageState} from "../util/AppStorage";
import {Navigate, useLocation, useParams} from "react-router-dom";
import {useTranslation} from 'react-i18next';
import Page, {GlobalPageMethods} from "../components/page/Page";
import {createAndNavigateToRepoItem, goToEditPublication} from "../publications/Publications";
import ApiRequests from "../util/api/ApiRequests";
import {faFileInvoice, faUser} from "@fortawesome/free-solid-svg-icons";
import IconButton from "../components/buttons/iconbutton/IconButton";
import Api from "../util/api/Api";
import Toaster from "../util/toaster/Toaster";
import {UserPermissions} from "../util/UserPermissions";
import DashboardHeader from "../styled-components/dashboard/DashboardHeader";
import ConceptContinuation from "./components/ConceptContinuation";
import ConceptCard from "../styled-components/dashboard/ConceptCard";
import VerificationPopup from "../verification/VerificationPopup";
import IconTasks from "../resources/icons/ic-tasks.svg"
import styled from "styled-components";
import useDocumentTitle from "../util/useDocumentTitle";
import {copyRepoItem, deleteRepoItem} from "./components/DashboardPublicationTable";
import DashboardUserPublicationTable from "./components/DashboardUserPublicationTable";
import {majorelle, SURFShapeLeft, white} from "../Mixins";
import ReactTaskTable from "./components/tasktable/ReactTaskTable";
import {useGlobalState} from "../util/GlobalState";
import {PublicationTableSort} from "../components/reacttable/tables/publication/ReactPublicationTable";
import DashboardFilters from "./components/filters/DashboardFilters";
import {useNavigation} from "../providers/NavigationProvider";
import DashboardSearch from "./components/search/DashboardSearch";
import HorizontalTabList from "../components/horizontaltablist/HorizontalTabList";
import {TASK_TABLE_TYPE} from "../util/TaskHelper";

function Dashboard(props) {
    const {t} = useTranslation();
    const [user] = useAppStorageState(StorageKey.USER);
    const [userRoles, setUserRoles] = useAppStorageState(StorageKey.USER_ROLES);
    const [userPermissions] = useAppStorageState(StorageKey.USER_PERMISSIONS);
    const [userPublications, setUserPublications] = useState([]);
    const [viewCompletedTasks, setViewCompletedTasks] = useState(false);
    const [openTasksCount, setOpenTasksCount] = useState(0);
    const [filteredOpenTaskCount, setFilteredOpenTaskCount] = useState(null)
    const [myTasksCount, setMyTasksCount] = useState(0);
    const [filteredMyTaskCount, setFilteredMyTaskCount] = useState(null)
    const [taskFilters, setTaskFilters] = useState({})
    const [taskFilterStates, setTaskFilterStates] = useState({})
    const [taskSearch, setTaskSearch] = useState(null)
    const [completedTasksCount, setCompletedTasksCount] = useState(0);
    const [isSideMenuCollapsed, setIsSideMenuCollapsed] = useGlobalState('isSideMenuCollapsed', false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const params = useParams();
    const navigate = useNavigation();
    const location = useLocation();
    const userIsSiteAdminOrSupporter = userRoles ? userRoles.find(role => role === 'Supporter' || role === 'Siteadmin') : false;
    const userIsOnlyExtern = UserPermissions.isOnlyExtern(userRoles);

    useDocumentTitle('Dashboard')

    useEffect(() => {
        if(typeof (user) !== 'undefined' && user != null) {
            getUserPublications();
        }
    }, [])

    useEffect(() => {
        if (typeof (user) !== 'undefined' && user != null) {
            ApiRequests.getExtendedPersonInformation(user, navigate,
                (data) => {
                    setUserRoles(data.groups.map(group => group.roleCode).filter(role => !!role && role !== 'null'))
                }, () => {}
            );
        }
    }, [])

    const filtersSet = () => {
        const appliedFilters = {};
        Object.entries(taskFilterStates).filter(([, value]) => value !== null).forEach(([key, value]) => (appliedFilters[key] = value))

        console.log(Object.entries(taskFilterStates))

        return Object.entries(appliedFilters).length > 0;
    }

    function handleRepoItemFileDownload(id, errorCallback = () => {}) {
        GlobalPageMethods.setFullScreenLoading(true)

        function onValidate(response) {
        }

        function onSuccess(response) {
            GlobalPageMethods.setFullScreenLoading(false)
            Api.downloadFileWithAccessTokenAndPopup(response.data.data.attributes.url, response.data.data.attributes.title)
        }

        function onLocalFailure(error) {
            errorCallback(error)
        }

        function onServerFailure(error) {
            if (error.response.status === 403) {
                navigate('/forbiddenfile', {replace:true});
            }
            errorCallback(error)
        }

        Api.get('repoItemFiles/' + id + `?utm_source=${window.location.hostname}`, onValidate, onSuccess, onLocalFailure, onServerFailure);
    }


    useEffect(() => {
        if (typeof (user) !== 'undefined' && user != null) {
            if (params.type === 'publicationfiles' && params.id !== undefined && params.id !== '') {
                handleRepoItemFileDownload(params.id, (error) => {
                    console.log(error);
                    GlobalPageMethods.setFullScreenLoading(false)
                    Toaster.showServerError(error)
                })
            }
        }
    }, [])

    if (user === null) {
        if (params.type && params.id) {
            return <Navigate to={'/login?redirect=' + window.location.pathname}/>
        } else if (location.search) {
            return <Navigate to={'/login' + location.search}/>
        } else {
            return <Navigate to={'/login'}/>
        }
    }

    function createRepoItem() {
        GlobalPageMethods.setFullScreenLoading(true)
        createAndNavigateToRepoItem(navigate, props,
            () => {
                GlobalPageMethods.setFullScreenLoading(false)
            },
            () => {
                GlobalPageMethods.setFullScreenLoading(false)
            })
    }


    function onClickEditPublication(itemProps) {
        goToEditPublication(navigate, itemProps)
    }

    function getStudentHeaderContent() {
        return (
            <StudentHeader className={"flex-row"}>
                {
                    UserPermissions.canCreateRepoItem(userPermissions) &&
                    <IconButton className={"icon-button-publications"}
                                icon={faFileInvoice}
                                text={t("dashboard.button.new_publication")}
                                onClick={() => {
                                    createRepoItem()
                                }}
                    />
                }
                <IconButton className={"icon-button-profile"}
                            icon={faFileInvoice}
                            text={t("dashboard.button.my_publications")}
                            onClick={() => {
                                navigate('/profile#owner')
                            }}
                />
            </StudentHeader>
        )
    }


    function getSiteAdminContent() {
        return (
            <SiteAdminHeader className={"flex-row"}>
                {
                    UserPermissions.canCreateRepoItem(userPermissions) &&
                    <IconButton className={"icon-button-publications"}
                                icon={faFileInvoice}
                                text={t("dashboard.button.new_publication")}
                                onClick={() => createRepoItem()}
                    />
                }
                <IconButton className={"icon-button-publications"}
                            icon={faUser}
                            text={t("dashboard.button.manage_groups")}
                            onClick={() => {
                                navigate('/organisation#groups')
                            }}
                />
                <IconButton className={"icon-button-publications"}
                            icon={faFileInvoice}
                            text={t("dashboard.button.my_publications")}
                            onClick={() => {
                                navigate('/profile#owner')
                            }}
                />
                <IconButton className={"icon-button-profile"}
                            icon={faFileInvoice}
                            text={t("dashboard.button.draft")}
                            onClick={() => {
                                navigate("/publications", { state: { detail: [PublicationTableSort.STATUS_CONCEPT] } });
                            }}
                />
            </SiteAdminHeader>
        )
    }


    function LatestConcepts() {
        if (userPublications) {
            return userPublications.slice(0, 3).map((element, index) => {
                return element.status === "Draft" &&
                    <ConceptCard key={index}
                                 props={element}
                                 status={element.status}
                                 lastEdited={element.lastEdited}
                                 title={element.title}
                                 subtitle={element.repoType}
                                 onCopyClick={(e) => {e.stopPropagation();onClickCopyRepoItem(element)}}
                                 onDeleteClick={(e) => {e.stopPropagation();onClickDeleteRepoItem(element)}}
                                 onEditClick={(e) => {e.stopPropagation();onClickEditPublication(element)}}
                />
            })
        }
    }


    function onClickCopyRepoItem(repoItem) {
        if (repoItem.permissions.canCopy) {
            VerificationPopup.show(t("publication.copy_confirmation.title"), t("publication.copy_confirmation.subtitle"), () => {
                GlobalPageMethods.setFullScreenLoading(true)
                copyRepoItem(repoItem.id, navigate, (responseData) => {
                    GlobalPageMethods.setFullScreenLoading(false)
                }, (error) => {
                    GlobalPageMethods.setFullScreenLoading(false)
                    Toaster.showServerError(error);
                })
            })
        }
    }


    function onClickDeleteRepoItem(repoItem) {
        if (repoItem.permissions.canDelete) {
            VerificationPopup.show(t("publication.delete_popup.title"), t("publication.delete_popup.subtitle"), () => {
                GlobalPageMethods.setFullScreenLoading(true)
                deleteRepoItem(repoItem.id, navigate, (responseData) => {
                    GlobalPageMethods.setFullScreenLoading(false)
                    const tempUserPublications = userPublications.filter((tempRepoItem) => {
                        return tempRepoItem.id !== responseData.data.id;
                    });
                    setUserPublications(tempUserPublications);
                }, (error) => {
                    GlobalPageMethods.setFullScreenLoading(false)
                    Toaster.showServerError(error);
                })
            })
        }
    }

    function getUserPublications() {
        const config = {
            params: {
                'filter[isRemoved]': false,
                'fields[repoItems]': 'title,lastEdited,status,isArchived',
                'filter[status]': "Draft",
                'filter[scope]': "on",
                'filter[authorID]': user.id,
                'page[size]': 3,
                'page[number]': 1,
            }
        };

        Api.jsonApiGet('repoItemSummaries', onValidate, onSuccess, onLocalFailure, onServerFailure, config);

        function onValidate(response) {
        }

        function onSuccess(response) {
            setUserPublications(response.data);
        }

        function onServerFailure(error) {
            if (error && error.response && error.response.status === 401) { //We're not logged, thus try to login and go back to the current url
                navigate('/login?redirect=' + window.location.pathname);
            }
            Toaster.showServerError(error)
        }

        function onLocalFailure(error) {
            Toaster.showServerError(error)
        }
    }

    const content =
        <>
            <DashboardHeader
                isSideMenuCollapsed={isSideMenuCollapsed}
                className={"row with-margin"}
                firstName={user.name}
                content={ userIsSiteAdminOrSupporter ? getSiteAdminContent() : (userIsOnlyExtern ? null : getStudentHeaderContent())}
            />

            <DashboardContainer className={"row with-margin"}>
                {userIsSiteAdminOrSupporter ?
                    <>
                        <div className={"title-row secondary"}>
                            <div className={"title"}>
                                <TaskHeaderIcon>
                                    <Icon src={IconTasks}/>
                                </TaskHeaderIcon>
                                <h2> {t("dashboard.tasks.table.title")}</h2>
                            </div>
                            { openTasksCount > 0 &&
                                <div className={'filter-row'}>
                                    <DashboardSearch onSearchChange={(val) => setTaskSearch(val?.length > 0 ? val : null)} />
                                     <DashboardFilters filters={taskFilters} onFilterChange={(filters) => setTaskFilterStates(filters)}/>
                                </div>
                            }
                        </div>
                        <div>
                            <HorizontalTabList
                                defaultActiveKey={0}
                                tabsTitles={[
                                    t("dashboard.tasks.tab_open_tasks.title"),
                                    t('dashboard.tasks.tab_my_tasks.title'),
                                    t('dashboard.tasks.tab_completed_tasks.title')
                                ]}
                                tabsCounts={
                                    [openTasksCount, myTasksCount, null]
                                }
                                selectedIndex={selectedIndex}
                                onTabClick={setSelectedIndex}
                            />
                            <div className={"horizontal-tab-content"}>
                                <div style={{display: selectedIndex === 0 ? "block" : "none"}}>
                                    <ReactTaskTable
                                        taskType={TASK_TABLE_TYPE.INCOMPLETE}
                                        search={taskSearch}
                                        filters={taskFilterStates}
                                        onTableFiltered={(metaObject) => {
                                            const count = metaObject?.count ?? 0;

                                            if (filtersSet()) {
                                                setFilteredOpenTaskCount(count)
                                            } else {
                                                setOpenTasksCount(count)
                                                setFilteredOpenTaskCount(null)
                                            }
                                        }}
                                        enablePagination={true}
                                        onFiltersLoad={(filters) => setTaskFilters(filters)}
                                    />
                                </div>

                                <div style={{display: selectedIndex === 1 ? "block" : "none"}}>
                                    <ReactTaskTable
                                        taskType={TASK_TABLE_TYPE.MINE}
                                        search={taskSearch}
                                        onTableFiltered={(metaObject) => {
                                            const count = metaObject?.count ?? 0;

                                            if (filtersSet()) {
                                                setFilteredMyTaskCount(count)
                                            } else {
                                                setMyTasksCount(count)
                                                setFilteredMyTaskCount(null)
                                            }
                                        }}
                                        enablePagination={true}
                                    />
                                </div>

                                <div style={{display: selectedIndex === 2 ? "block" : "none"}}>
                                    <ReactTaskTable
                                        isDone={true}
                                        taskType={TASK_TABLE_TYPE.COMPLETED}
                                        search={taskSearch}
                                        enablePagination={true}
                                    />
                                </div>
                            </div>
                        </div>
                    </>

                    : !userIsOnlyExtern &&

                    <> { userPublications && userPublications.length !== 0 &&
                            <>
                                <ConceptContinuation
                                    content={LatestConcepts()}
                                />
                                <StudentDashboardDivider/>
                            </>
                        }

                        <DashboardUserPublicationTable
                            userId={user.id}
                            onClickEditPublication={() => onClickEditPublication}
                        />
                    </>

                }
            </DashboardContainer>
        </>;

    return <Page id="dashboard"
                 content={content}
                 menuButtonColor='white'
                 showDarkGradientOverlay={false}
                 showHalfPageGradient={false}
                 activeMenuItem={"dashboard"}
                 showNavigationBarGradient={false}/>;
}

const StudentHeader = styled.div `
    gap: 10px;
`;

const StudentDashboardDivider = styled.hr `
    width: 100%;
    border-color: black;
    border: 0.7px solid #D2D2D2;
    margin-top: 37px;
`;

const SiteAdminHeader = styled.div `
    gap: 10px;
`;

const CompletedTasksTitle = styled.div `
    display: flex; 
    align-items: center;
    gap: 9px;
    color: ${majorelle};
    font-size: 12px;
    cursor: pointer;
    width: fit-content;
`;

const CompletedTaskContainer = styled.div `
    visibility: ${props => props.viewCompletedTasks === true ? 'visible' : 'hidden'}
`;

const DashboardContainer = styled.div `
    padding-top: 30px; 
    padding-bottom: 30px;
`;

export const TaskHeaderIcon = styled.div`
    background: ${white};
    ${SURFShapeLeft};
    width: ${props => props.width ?? "47px"};
    height: ${props => props.height ?? "47px"};
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    margin-right: 22px;
`;

export const Icon = styled.img`
    width: ${props => props.width ?? "18px"};
`;

export default Dashboard;
