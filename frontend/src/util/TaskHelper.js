import React from "react";
import i18n, {t} from "i18next";
import DOMPurify from "dompurify";
import {HelperFunctions} from "./HelperFunctions";
import {ReactComponent as IconCalendarDays} from "../resources/icons/ic-calendar-days.svg";
import styled from "styled-components";

export const TASK_TABLE_TYPE = {
    INCOMPLETE : "INCOMPLETE",
    MINE : "MINE",
    COMPLETED: "COMPLETED"
}

export const TASK_TYPE = {
    CLAIM : "CLAIM",
    REVIEW : "REVIEW",
    FILL: "FILL",
    RECOVER: "RECOVER",
    ASSIGN: "ASSIGN"
}

export const TASK_ACTION = {
    ASSIGN : "ASSIGN",
    HANDLE : "HANDLE",
    APPROVE : "APPROVE",
    DECLINE: "DECLINE",
    DELETE: "DELETE",
    FINISH: "FINISH"
}

export const TASK_ACTION_BUTTON_TYPE = {
    POSITIVE : "POSITIVE",
    NEGATIVE: "NEGATIVE"
}

class TaskHelper {

    static getRepoTypeTitle(type){
        switch (type) {
            case 'PublicationRecord': {
                return i18n.t("repoitem.type.publicationrecord")
            }
            case 'LearningObject': {
                return i18n.t("repoitem.type.learningobject")
            }
            case 'ResearchObject': {
                return i18n.t("repoitem.type.researchobject")
            }
            case 'Dataset': {
                return i18n.t("repoitem.type.dataset")
            }
            default:
                return i18n.t("repoitem.type.publication")
        }
    }

    static getPersonName(person, nullString = "") {
        return person?.name ?? nullString
    }

    static getTaskTitle(task) {
        const taskData = JSON.parse(task.data)
        switch (task.type) {
            case TASK_TYPE.CLAIM: {
                const claim = taskData.claim
                const nameOfPersonToClaim = claim.claimedPerson.fullName
                const nameOfInstituteMakingClaim = DOMPurify.sanitize(claim.instituteTitle)

                return i18n.t("dashboard.tasks.task_title.claim", {
                    institute: nameOfInstituteMakingClaim,
                    personName: `<a href='profile/${taskData.claim.claimedPerson.id}'>` + DOMPurify.sanitize(nameOfPersonToClaim) + `</a>`
                })
            }
            case TASK_TYPE.REVIEW: {
                const repoItem = taskData.repoItem
                const person = taskData.repoItem.author
                return i18n.t("dashboard.tasks.task_title.review",{
                    objectTitle: `<a href='publications/${repoItem.id}'>` + DOMPurify.sanitize(HelperFunctions.truncate(repoItem.title, 50)) + `</a>`,
                    personName: `<a href='profile/${person.id}'>`+ DOMPurify.sanitize(person.fullName) + `</a>`
                })
            }
            case TASK_TYPE.FILL: {
                const repoItem = taskData.fillRepoItem
                return i18n.t("dashboard.tasks.task_title.fill",{
                    objectTitle: `<a href='publications/${repoItem.id}'>` + DOMPurify.sanitize(HelperFunctions.truncate(repoItem.title, 50)) + `</a>`
                })
            }
            case TASK_TYPE.RECOVER: {
                const repoItem = taskData.deleteRepoItem
                const person = taskData.deleteRepoItem.author

                if (person) {
                    return i18n.t("dashboard.tasks.task_title.recover.v2", {
                        personName: `<a href='profile/${person.id}?source=tasks'>` + DOMPurify.sanitize(person.fullName) + `</a>`,
                        objectTitle: `<a href='publications/${repoItem.id}?source=tasks'>` + DOMPurify.sanitize(HelperFunctions.truncate(repoItem.title, 50)) + `</a>`
                    })
                } else {
                    return i18n.t("dashboard.tasks.task_title.recover.v1", {
                        objectTitle: `<a href='publications/${repoItem.id}?source=tasks'>` + DOMPurify.sanitize(HelperFunctions.truncate(repoItem.title, 50)) + `</a>`
                    })
                }
            }
        }
    }


    static getTaskActionButtonText(task, actionType) {
        switch (task.type) {
            case TASK_TYPE.CLAIM: {
                if (actionType === TASK_ACTION_BUTTON_TYPE.POSITIVE) {
                    return i18n.t("dashboard.tasks.actions.accept")
                } else if (actionType === TASK_ACTION_BUTTON_TYPE.NEGATIVE) {
                    return i18n.t("dashboard.tasks.actions.reject")
                } else {
                    return ""
                }
            }
            case TASK_TYPE.REVIEW: {
                if (actionType === TASK_ACTION_BUTTON_TYPE.POSITIVE) {
                    return i18n.t("dashboard.tasks.actions.approve")
                } else if (actionType === TASK_ACTION_BUTTON_TYPE.NEGATIVE) {
                    return i18n.t("dashboard.tasks.actions.decline")
                } else {
                    return ""
                }
            }
            case TASK_TYPE.FILL: {
                if (actionType === TASK_ACTION_BUTTON_TYPE.POSITIVE) {
                    return i18n.t("dashboard.tasks.actions.finish")
                } else if (actionType === TASK_ACTION_BUTTON_TYPE.NEGATIVE) {
                    return i18n.t("dashboard.tasks.actions.delete")
                } else {
                    return ""
                }
            }
            case TASK_TYPE.RECOVER: {
                if (actionType === TASK_ACTION_BUTTON_TYPE.POSITIVE) {
                    return i18n.t("dashboard.tasks.actions.approve")
                } else if (actionType === TASK_ACTION_BUTTON_TYPE.NEGATIVE) {
                    return i18n.t("dashboard.tasks.actions.recover")
                } else {
                    return ""
                }
            }
        }
    }

    static getTypeTitle(type) {
        switch (type) {
            case TASK_TYPE.CLAIM: {
                return i18n.t("dashboard.tasks.type.claim")
            }
            case TASK_TYPE.REVIEW: {
                return i18n.t("dashboard.tasks.type.review")
            }
            case TASK_TYPE.FILL: {
                return i18n.t("dashboard.tasks.type.fill")
            }
            case TASK_TYPE.RECOVER: {
                return i18n.t("dashboard.tasks.type.recover")
            }
        }
    }

    static getRepoTypeTitle(type){
        switch (type) {
            case 'PublicationRecord': {
                return i18n.t("repoitem.type.publicationrecord")
            }
            case 'LearningObject': {
                return i18n.t("repoitem.type.learningobject")
            }
            case 'ResearchObject': {
                return i18n.t("repoitem.type.researchobject")
            }
            case 'Dataset': {
                return i18n.t("repoitem.type.dataset")
            }
        }
    }

    static getDate(date) {
        if (date === null || date === undefined || date === "") {
            return null;
        }

        const dateFormat = HelperFunctions.getDateFormat(date, {
            year: 'numeric',
            month: 'short',
            day: '2-digit'
        })

        return <ReactTaskTableDateColumn>
            <IconCalendarDays />
            <div>{dateFormat.day} {dateFormat.month} {dateFormat.year}</div>
        </ReactTaskTableDateColumn>
    }
}

const ReactTaskTableDateColumn = styled.div `
    display: flex;
    flex-direction: row;
    gap: 20px;
`;

export default TaskHelper;