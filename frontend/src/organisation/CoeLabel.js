import styled from "styled-components";
import {cultured, maximumYellow} from "../Mixins";

const Label = styled.span`
    display: flex;
    align-items: center;
    gap: 9px;
    font-family: 'Open Sans', sans-serif;
    font-weight: 700;
    background-color: ${cultured};
    border-radius: 5px;
    padding: 0 10px;
    margin-right: 20px;
`

const Indicator = styled.div`
    width: 10px;
    height: 10px;
    background-color: ${maximumYellow};
    border-radius: 50%;
`


export function CoeLabel() {
  return <Label><Indicator />CoE</Label>;
}