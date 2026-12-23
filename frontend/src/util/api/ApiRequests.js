import ValidationError from "../ValidationError";
import Api from "./Api";
import Toaster from "../toaster/Toaster";

class ApiRequests {

    static getExtendedPersonInformation(user, navigate, successCallback, errorCallback) {
        const config = {
            params: {
                'fields[institutes]': 'title,conextCode,permissions,isUsersConextInstitute,totalPublicationsCount,isBaseScopeForUser',
                'fields[groups]': 'title,permissions,userPermissions,roleCode,codeMatrix,partOf,labelNL,labelEN'
            }
        };
        Api.jsonApiGet('persons/' + user.id + '?include=groups,groups.partOf,groups.partOf.image,config', onValidate, onSuccess, onLocalFailure, onServerFailure, config);

        function onValidate(response) {
            if (!(response.data.groups && response.data.groups.length > 0)) {
                throw new ValidationError("Person doesn't have a group")
            }
            let group = response.data.groups[0];

            if (!(group.partOf)) {
                throw new ValidationError("Person's group not partOf an institute")
            }
        }

        function onSuccess(response) {
            successCallback(response.data)
        }

        function onServerFailure(error) {
            if (error && error.response && error.response.status === 401) { //We're not logged, thus try to login and go back to the current url
                navigate('/login');
            }
            errorCallback(error)
        }

        function onLocalFailure(error) {
            errorCallback(error)
        }
    }
}

export default ApiRequests;