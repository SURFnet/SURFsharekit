import React from 'react';
import ModalButton, {MODAL_ALIGNMENT, MODAL_VERTICAL_ALIGNMENT} from "../../../styled-components/buttons/ModalButton";
import BasicDropdownList from "../../../styled-components/dropdowns/dropdown-lists/BasicDropdownList";
import BasicDropdownItem from "../../../styled-components/dropdowns/dropdown-items/BasicDropdownItem";
import SURFButton from "../../../styled-components/buttons/SURFButton";
import {greyLight, spaceCadet, white} from "../../../Mixins";
import {faChevronDown} from "@fortawesome/free-solid-svg-icons";
import styled from "styled-components";
import {GlobalPageMethods} from "../../../components/page/Page";
import Toaster from "../../../util/toaster/Toaster";
import Api from "../../../util/api/Api";
import {TASK_ACTION, TASK_TYPE} from "../../../util/TaskHelper";
import {useTranslation} from "react-i18next";
import {useNavigation} from "../../../providers/NavigationProvider";
import UpdateTaskPersonPopup from "../UpdateTaskPersonPopup/UpdateTaskPersonPopup";
import {StorageKey, useAppStorageState} from "../../../util/AppStorage";
import VerificationPopup from "../../../verification/VerificationPopup";
import RestorePublicationPopup from "../../../publications/restorepublicationpopup/RestorePublicationPopup";

function ActionCell(props) {
    const {
        task,
        onActionSuccess
    } = props

    const {t} = useTranslation();
    const navigate = useNavigation();
    const [user] = useAppStorageState(StorageKey.USER);

    return (
        <Cell>
            <ModalButton
                modalHorizontalAlignment={MODAL_ALIGNMENT.LEFT}
                modalVerticalAlignment={MODAL_VERTICAL_ALIGNMENT.BOTTOM}
                modal={
                    <BasicDropdownList
                        dropdownItems={getDropdownItems(task)}
                    />
                }
                button={
                    <SURFButton
                        width={"135px"}
                        backgroundColor={white}
                        text={t("dashboard.tasks.dropdown_titles.actions")}
                        textSize={"12px"}
                        textColor={spaceCadet}
                        border={`1px solid ${spaceCadet}`}
                        iconEnd={faChevronDown}
                        iconEndSize={"6px"}
                        padding={"0 10px"}
                    />
                }
            />
        </Cell>
    )

    function getDropdownItems(task) {
        if (task) {
            const claimedById = task.claimedBy?.id != null ? String(task.claimedBy.id) : null;
            const isClaimedByLoggedInUser = claimedById != null && user?.id != null && claimedById === String(user.id);
            const isUnassigned = claimedById == null;
            // Anyone who can see the task may handle it, as long as nobody else picked it up.
            // An unassigned task is assigned to the user who handles it.
            const canHandle = isUnassigned || isClaimedByLoggedInUser;

            const dropdownItems = [];

            if (canHandle) {
                switch (task.type) {
                    case TASK_TYPE.CLAIM:
                        dropdownItems.push(
                            new BasicDropdownItem(
                                t("dashboard.tasks.dropdown_titles.approve"),
                                t("dashboard.tasks.tooltips.accept_claim"),
                                () => {
                                    patchTask(task, TASK_ACTION.APPROVE);
                                }
                            ),
                            new BasicDropdownItem(
                                t("dashboard.tasks.dropdown_titles.decline"),
                                t("dashboard.tasks.tooltips.decline_claim"),
                                () => {
                                    patchTask(task, TASK_ACTION.DECLINE);
                                }
                            )
                        );
                        break;

                    case TASK_TYPE.RECOVER:
                        dropdownItems.push(
                            new BasicDropdownItem(
                                t("dashboard.tasks.dropdown_titles.approve_deletion"),
                                null,
                                () => {
                                    VerificationPopup.show(
                                        t("dashboard.tasks.approve_deletion_popup.title"),
                                        t("dashboard.tasks.approve_deletion_popup.subtitle"),
                                        () => {
                                            patchTask(task, TASK_ACTION.APPROVE, {
                                                successMessage: t("dashboard.tasks.toasts.deletion_approved")
                                            });
                                        }
                                    );
                                }
                            ),
                            new BasicDropdownItem(
                                t("dashboard.tasks.dropdown_titles.recover_publication"),
                                null,
                                () => {
                                    RestorePublicationPopup.show((reason) => {
                                        patchTask(task, TASK_ACTION.DECLINE, {
                                            reasonOfDecline: reason,
                                            successMessage: t("dashboard.tasks.toasts.publication_recovered")
                                        });
                                    }, 'tasks');
                                }
                            ),
                            createHandleItem(task, isUnassigned)
                        );
                        break;

                    default:
                        dropdownItems.push(createHandleItem(task, isUnassigned));
                        break;
                }
            }

            dropdownItems.push(
                new BasicDropdownItem(
                    t("dashboard.tasks.dropdown_titles.assign"),
                    null,
                    () => {
                        UpdateTaskPersonPopup.show(
                            task.instituteUuid,
                            t("dashboard.tasks.dropdown_titles.assign"),
                            null,
                            (selectedUserId) => {
                                patchTask(task, TASK_ACTION.ASSIGN, {userId: selectedUserId});
                            }
                        );
                    }
                )
            );

            return dropdownItems;
        }
    }

    function createHandleItem(task, isUnassigned) {
        return new BasicDropdownItem(
            t("dashboard.tasks.dropdown_titles.handle"),
            null,
            () => {
                const openPublication = () => navigate(`/publications/${task.repoItem.id}?source=tasks`);
                if (isUnassigned) {
                    // Assign the task to the current user first, so nobody else picks it up while handling it
                    patchTask(task, TASK_ACTION.ASSIGN, {userId: user.id, onSuccess: openPublication});
                } else {
                    openPublication();
                }
            }
        );
    }

    function getDefaultSuccessMessage(action) {
        switch (action) {
            case TASK_ACTION.ASSIGN:
                return t("dashboard.tasks.toasts.assigned")
            case TASK_ACTION.APPROVE:
                return t("dashboard.tasks.toasts.approved")
            case TASK_ACTION.DECLINE:
                return t("dashboard.tasks.toasts.declined")
            default:
                return ""
        }
    }

    function patchTask(task, action, {userId = null, reasonOfDecline = null, successMessage = null, onSuccess: onSuccessCallback = null} = {}) {
        GlobalPageMethods.setFullScreenLoading(true)

        function onValidate(response) {
        }

        function onSuccess(response) {
            GlobalPageMethods.setFullScreenLoading(false)

            if (onSuccessCallback) {
                onSuccessCallback(response)
                return
            }

            Toaster.showToaster({message: successMessage ?? getDefaultSuccessMessage(action)})
            onActionSuccess(task.id)
        }

        function onServerFailure(error) {
            GlobalPageMethods.setFullScreenLoading(false)
            if(error.response.status === 404 || error.response.status === 410) {
                Toaster.showToaster({type: "info", message: t("dashboard.tasks.not_found")})
                onActionSuccess(task.id)
            } else {
                Toaster.showServerError(error)
            }
            if (error.response.status === 401) { //We're not logged, thus try to login and go back to the current url
                navigate('/login?redirect=' + window.location.pathname);
            }
        }

        function onLocalFailure(error) {
            GlobalPageMethods.setFullScreenLoading(false)
            Toaster.showServerError(error);
        }

        const config = {
            headers: {
                "Content-Type": "application/vnd.api+json",
            }
        }

        const attributes = {}

        switch (action) {
            case TASK_ACTION.ASSIGN:
                attributes.claimedBy = userId
                attributes.claimedAt = new Date().toISOString().replace('T', ' ').substring(0, 19)
                break;
            case TASK_ACTION.APPROVE:
                attributes.action = action
                attributes.reasonOfDecline = reasonOfDecline
                break;
            case TASK_ACTION.DECLINE:
                attributes.action = action
                attributes.reasonOfDecline = reasonOfDecline
                break;
        }

        const patchData = {
            "data": {
                "type": "task",
                "id": task.id,
                "attributes": attributes
            }
        };

        const url = "tasks/" + task.id
        Api.patch(url, onValidate, onSuccess, onLocalFailure, onServerFailure, config, patchData)
    }
}

const Cell = styled.div`
    display: flex;
    flex-direction: row;
    gap: 15px;
    border-left: 1px solid ${greyLight};
    padding-left: 25px;
`;

export default ActionCell;