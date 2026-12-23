import withReactContent from "sweetalert2-react-content";
import Swal from "sweetalert2";
import React from "react";
import UpdateOwnerPopupContent from "./UpdateOwnerPopupContent";

const SwalUpdateOwnerPopup = withReactContent(Swal)

class UpdateOwnerPopup {
    static show(repoItemId, currentOwnerId, onConfirm){
        SwalUpdateOwnerPopup.fire({
            html: (
                <UpdateOwnerPopupContent
                    repoItemId={repoItemId}
                    currentOwnerId={currentOwnerId}
                    onCancel={() => {
                        SwalUpdateOwnerPopup.close()
                    }}
                    onConfirm={(selectedUserId) => {
                        onConfirm(selectedUserId)
                        SwalUpdateOwnerPopup.close();
                    }}
                />
            ),
            heightAuto: false,
            showCancelButton: false,
            showConfirmButton: false
        });
    }
}

export default UpdateOwnerPopup;