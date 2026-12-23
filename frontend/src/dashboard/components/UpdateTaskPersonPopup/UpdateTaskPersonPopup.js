import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import React from "react";
import {UpdateTaskPersonPopupContent} from "./UpdateTaskPersonPopupContent";

const SwalVerificationPopup = withReactContent(Swal)

class UpdateTaskPersonPopup {
    static show(instituteId, title, subtitle, onConfirm, displayConfirmButtonOnly = false, cancelTimeoutMS = null, smallSubtitle = false) {
        SwalVerificationPopup.fire({
            html: (
                <UpdateTaskPersonPopupContent
                    instituteId={instituteId}
                    onConfirm={(selectedUserId) => {
                        onConfirm(selectedUserId)
                        SwalVerificationPopup.clickConfirm();
                    }}
                    onCancel={() => {
                        SwalVerificationPopup.clickCancel();
                    }}
                />
            ),
            width: 700,
            timer: cancelTimeoutMS,
            showCancelButton: false,
            showConfirmButton: false,
            customClass: {
                popup: "update-task-person-popup",
                container: "update-task-person-container",
                content: "update-task-person-content",
            }
        })
    }
}

export default UpdateTaskPersonPopup;