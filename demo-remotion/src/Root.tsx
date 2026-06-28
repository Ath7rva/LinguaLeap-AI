import "./index.css";
import { Composition } from "remotion";
import { MyComposition } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LinguaLeapDemo"
        component={MyComposition}
        durationInFrames={5376}
        fps={60}
        width={1920}
        height={1080}
      />
    </>
  );
};
