import React, {useEffect, useRef, useState} from 'react';
import './tasktable.scss';
import {useTranslation} from "react-i18next";
import Api from "../../../util/api/Api";
import Toaster from "../../../util/toaster/Toaster";
import styled from "styled-components";
import {flame, majorelle, nunitoExtraBold, oceanGreen, SURFShapeLeft, white} from "../../../Mixins";
import {StorageKey, useAppStorageState} from "../../../util/AppStorage";
import {
    ReactTable,
    ReactTableEmptyState,
    ReactTableLoadingIndicator,
} from "../../../components/reacttable/reacttable/ReactTable";
import TaskHelper, {TASK_TABLE_TYPE} from "../../../util/TaskHelper";
import {ThemedA} from "../../../Elements";
import ActionCell from "../action-cell/ActionCell";
import EmptyPlaceholder from "../../../resources/images/tasks-empty.png"
import CompletedActionCell from "../action-cell/CompletedActionCell";
import {UpdateTaskCountEvent} from "../../../util/events/Events";
import {useNavigation} from "../../../providers/NavigationProvider";
import {faCheck, faTimes} from "@fortawesome/free-solid-svg-icons";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {Tooltip} from "../../../components/field/FormField";

function ReactTaskTable(props) {
    const [user] = useAppStorageState(StorageKey.USER);
    const [tasks, setTasks] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigation()
    const {t} = useTranslation();
    const paginationCountRef = useRef();
    const cancelToken = useRef();

    const [pageIndex, setPageIndex] = useState(0)

    let filtersSet = false
    const noTasks = tasks && tasks.length === 0

    useEffect(() => {
        // TODO: get sortBy if needed
        handleReloadData([], 0, true)
    }, [props.filters, props.search])

    // Column helpers
    const createTitleColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.title")}</span>]
        },
        accessor: 'nope',
        disableSortBy: true,
        style: {
            width: "25%"
        },
        Cell: cellProps => {
            return <TaskRowTitle>
                <div dangerouslySetInnerHTML={{__html: TaskHelper.getTaskTitle(cellProps.row.original) }} />
            </TaskRowTitle>
        },
    })

    const createTypeColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.type")}</span>]
        },
        accessor: 'type',
        disableSortBy: true,
        Cell: cellProps => {
            return TaskHelper.getTypeTitle(cellProps.value)
        }
    })

    const createInstituteColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.organization")}</span>]
        },
        accessor: 'institute',
        disableSortBy: true,
        Cell: cellProps => cellProps.value
    })

    const createCreatedAtColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.created_at")}</span>]
        },
        accessor: 'date',
        disableSortBy: true,
        Cell: cellProps => {
            return TaskHelper.getDate(cellProps.value)
        }
    })

    const createAssignedAtColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.assigned_at")}</span>]
        },
        accessor: 'claimedAt',
        disableSortBy: true,
        Cell: cellProps => {
            const claimedAt = cellProps.value;
            const claimedBy = cellProps.row.original.claimedBy;
            const fallback = claimedBy
                ? t("dashboard.tasks.empty.unknown_date")
                : t("dashboard.tasks.empty.unassigned");

            return (
                <NullableCellValue value={claimedAt} fallback={fallback}>
                    {TaskHelper.getDate(claimedAt)}
                </NullableCellValue>
            );
        }
    })

    const createAssignedToColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.assigned_to")}</span>]
        },
        accessor: 'claimedBy',
        disableSortBy: true,
        Cell: cellProps => {
            return (
                <NullableCellValue
                    value={cellProps.value}
                    fallback={t("dashboard.tasks.empty.unassigned")}
                >
                    {TaskHelper.getPersonName(cellProps.value)}
                </NullableCellValue>
            );
        }
    })

    const createCompletedByColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.completed_by")}</span>]
        },
        accessor: 'completedBy',
        disableSortBy: true,
        Cell: cellProps => {
            const completedBy = TaskHelper.getPersonName(cellProps.value);
            const completedAt = TaskHelper.getDate(cellProps.row.original.completedAt) ?? "";

            return (
                <NullableCellValue
                    value={cellProps.value}
                    fallback={t("dashboard.tasks.empty.unknown_user")}
                >
                    {completedBy + "\n" + completedAt}
                </NullableCellValue>
            );
        }
    })

    const createStatusColumn = () => ({
        Header: () => {
            return [<span className={"border"}>{t("dashboard.tasks.header.status")}</span>]
        },
        accessor: 'state',
        disableSortBy: true,
        Cell: cellProps => {
            const state = cellProps.value;
            const action = cellProps.row.original.action;
            const reasonOfDecline = cellProps.row.original.reasonOfDecline;

            return (
                <StatusCellValue
                    value={state}
                    action={action}
                    approvedText={t("dashboard.tasks.status.approved")}
                    declinedText={t("dashboard.tasks.status.declined")}
                    reasonOfDecline={reasonOfDecline}
                >
                    {state}
                </StatusCellValue>
            );
        }
    })

    const createActionColumn = () => ({
        Header: () => {
            return null // No column header
        },
        accessor: 'action',
        disableSortBy: true,
        Cell: cellProps => {
            return props.isDone ?
                <CompletedActionCell
                    task={cellProps.row.original}
                    onDeleteSuccess={(taskId) => {
                        handleSuccessfulActionOnTask(taskId)
                    }}
                />
                :
                <ActionCell
                    task={cellProps.row.original}
                    onActionSuccess={(taskId) => {
                        handleSuccessfulActionOnTask(taskId)
                    }}
                />
        }
    })

    const getColumns = () => {
        const baseColumns = [
            createTitleColumn(),
            createTypeColumn(),
            createInstituteColumn(),
            createCreatedAtColumn(),
            createAssignedAtColumn(),
        ];

        switch (props.taskType) {
            case TASK_TABLE_TYPE.INCOMPLETE:
                return [
                    ...baseColumns,
                    createAssignedToColumn(),
                    createActionColumn()
                ];
            case TASK_TABLE_TYPE.MINE:
                return [
                    ...baseColumns,
                    createAssignedToColumn(),
                    createActionColumn()
                ];
            case TASK_TABLE_TYPE.COMPLETED:
                return [
                    ...baseColumns,
                    createCompletedByColumn(),
                    createStatusColumn()
                ];
            default:
                return baseColumns;
        }
    }

    const columns = React.useMemo(
        () => getColumns(),
        [tasks, t, props.isDone]
    )

    const handleReloadData = (sortBy, pageIndex, force = false) => {
        if (!isLoading || force) {
            setPageIndex(pageIndex)
            getTasks(sortBy, pageIndex);
        }
    }

    const handleSuccessfulActionOnTask = (taskId) => {
        var nextPageIndex = pageIndex

        const updatedTasks = tasks.filter(task => task.id !== taskId)
        if((!updatedTasks || updatedTasks.length === 0) && paginationCountRef.current === (pageIndex + 1)) {
            // If the selected page is the last one and the action was performed on the last item on this page,
            // the total pageCount and pageIndex are reduced here so the api call is made with the correct parameters
            // and the Pagination component shows the right amount of total pages
            paginationCountRef.current = (paginationCountRef.current - 2)
            nextPageIndex = nextPageIndex > 0 ? pageIndex - 1 : pageIndex
        }
        handleReloadData([], nextPageIndex)
    }

    const reactTableLoadingIndicator = <ReactTableLoadingIndicator
        loadingText={t('dashboard.tasks.table.loading')}/>;
    const completedTaskTableEmptyState = <ReactTableEmptyState title={t('dashboard.tasks.empty.title')} />
    const taskTableEmptyState = <EmptyTaskTablePlaceholderWrapper>
                                    <EmptyTaskTablePlaceholder src={EmptyPlaceholder} alt=""/>
                                    <EmptyTaskTableText>{t("dashboard.tasks.table.empty.title")}</EmptyTaskTableText>
                                </EmptyTaskTablePlaceholderWrapper>


    if (!user) {
        return null
    }

    return  <div>
                <ReactTableWrapper isHidden={noTasks && !isLoading} isDone={props.isDone}>
                    <ReactTable columns={columns}
                                tableRows={tasks}
                                cellsAreLinks={false}
                                enablePagination={props.enablePagination ?? false}
                                pageCount={paginationCountRef.current ?? -1}
                                onReloadData={handleReloadData}
                                loadingIndicator={reactTableLoadingIndicator}
                                isLoading={isLoading}
                                separatedRows={true}
                                isDone={props.isDone}
                                emptyState={props.isDone ? completedTaskTableEmptyState : taskTableEmptyState}
                    />
                </ReactTableWrapper>
            </div>

    function NullableCellValue({value, fallback = "", children}) {
        const isNull = value == null;

        return (
            <span style={isNull ? {opacity: 0.5, fontStyle: "italic"} : {}}>
                {isNull ? fallback : children}
            </span>
        );
    }

    function StatusCellValue({action, approvedText, declinedText, reasonOfDecline}) {
        const statusConfig = {
            APPROVE: {
                icon: faCheck,
                color: oceanGreen,
                text: approvedText,
                reasonOfDecline: null
            },
            DECLINE: {
                icon: faTimes,
                color: flame,
                text: declinedText,
                reasonOfDecline: reasonOfDecline
            }
        };

        const status = statusConfig[action];

        return (
            <span
                style={{display: "inline-flex", alignItems: "center", gap: "6px"}}
            >
                <FontAwesomeIcon
                    icon={status.icon}
                    style={{width: "20px", height: "20px", color: status.color}}
                />
                <span>{status.text}</span>
                {status.reasonOfDecline &&
                    <Tooltip
                        contentElement={
                            <div style={{maxWidth: "200px"}}>
                                <div style={{color: flame, fontWeight: 700, marginBottom: "6px"}}>
                                    {t("dashboard.tasks.status.reason_of_decline")}
                                </div>
                                <div>
                                    {reasonOfDecline}
                                </div>
                            </div>
                        }
                    />
                }
            </span>
        );
    }

    function getTasks(sortBy = [], pageIndex = 0) {
        // Reset tasks
        if(tasks !== null) {
            setTasks([])
        }
        setIsLoading(true)

        // Default config
        const config = {
            params: {
                'sort': 'created'
            }
        };

        if (props.isDone) {
            config.params["include"] = "completedBy"
        }

        if (props.enablePagination === true) {
            config.params['page[size]'] = 10
            config.params['page[number]'] = pageIndex + 1
        }

        if (props.filters) {
            const appliedFilters = {};
            Object.entries(props.filters).filter(([, value]) => value !== null).forEach(([key, value]) => (appliedFilters[key] = value));

            filtersSet = Object.entries(appliedFilters).length > 0;

            if (Object.entries(appliedFilters).length > 0) {
                for (const appliedFilter in appliedFilters) {
                    config.params[`additionalFilter[${appliedFilter}][EQ]`] = appliedFilters[appliedFilter];
                }
            }
        }

        if (props.search?.length) {
            config.params[`additionalFilter[search][EQ]`] = props.search
        }

        config.cancelToken = cancelToken.current;
        let apiUrl;
        switch (props.taskType) {
            case TASK_TABLE_TYPE.INCOMPLETE:
                apiUrl = "/tasks?filter[state][EQ]=INITIAL";
                break;
            case TASK_TABLE_TYPE.MINE:
                apiUrl = `/tasks?filter[claimedBy]=${user.id}&filter[state][EQ]=INITIAL`;
                break;
            case TASK_TABLE_TYPE.COMPLETED:
                apiUrl = `/tasks?filter[completedBy]=${user.id}&filter[state][EQ]=DONE`;
                break;
        }
        cancelToken.current = Api.jsonApiGet(apiUrl, onValidate, onSuccess, onLocalFailure, onServerFailure, config);

        function onValidate(response) {
        }

        function onSuccess(response) {
            setIsLoading(false)
            paginationCountRef.current = parseInt(new URLSearchParams(response.links.last).get("page[number]"))
            setTasks(response.data);

            if (props.onFiltersLoad) {
                props.onFiltersLoad(response.filters)
            }

            if (props.onTableFiltered) {
                props.onTableFiltered({
                    query: null,
                    count: response.meta.totalCount
                })
            }

            if (!props.isDone && filtersSet === false) {
                // Only dispatch event for unfinished tasks
                window.dispatchEvent(new UpdateTaskCountEvent({count: response.meta.totalCount}))
            }
        }

        function onServerFailure(error) {
            Toaster.showServerError(error)
            if (error && error.response && error.response.status === 401) { //We're not logged, thus try to login and go back to the current url
                navigate('/login?redirect=' + window.location.pathname);
            }
        }

        function onLocalFailure(error) {
            Toaster.showServerError(error)
        }
    }
}

const TaskRowTitle = styled(ThemedA)`
    & a {
        color: ${majorelle};
        text-decoration: underline;
    }
`;

const EmptyTaskTablePlaceholder = styled.img`
    width: 70px;
`;

const EmptyTaskTablePlaceholderWrapper = styled.div`
    width: 100%;
    background: ${white};
    ${SURFShapeLeft};
    padding: 30px;
    gap: 20px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    margin-bottom: 100px;
`;

const EmptyTaskTableText = styled.div`
    ${nunitoExtraBold};
    font-size: 25px;
`;

const ReactTableWrapper = styled.div`
    ${props => !props.isDone && (`visibility: ${props => props.isHidden ? "hidden" : "visible"}`)};
`;

export default ReactTaskTable;